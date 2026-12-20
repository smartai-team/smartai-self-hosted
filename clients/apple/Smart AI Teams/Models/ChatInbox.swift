import Foundation

/// Sidebar grouping aligned with web `ChatPage` (`channels` | `direct_agents` | `meetings`).
struct ChatInbox: Equatable {
    struct ChannelRow: Equatable, Identifiable {
        let id: String
        let name: String
        let session: ChatSession
    }

    struct AgentRow: Equatable, Identifiable {
        let agentId: String
        let dmSession: ChatSession?
        let subchats: [ChatSession]

        var id: String { agentId }
    }

    let channels: [ChannelRow]
    let agents: [AgentRow]
    let meetings: [MeetingItem]
    let pinned: [ChatSession]
    let unread: [ChatSession]

    /// Keep the directory independent of the inbox, including on a fresh workspace.
    static func availableAgents(_ agents: [AgentSummary]) -> [AgentSummary] {
        var seen = Set<String>()
        return agents.filter {
            $0.disabled != true && !trim($0.id).isEmpty && seen.insert($0.id).inserted
        }.sorted {
            let order = $0.displayName.localizedCaseInsensitiveCompare($1.displayName)
            return order == .orderedSame ? $0.id < $1.id : order == .orderedAscending
        }
    }

    static func subchatAgent(for session: ChatSession, agents: [AgentSummary]) -> String? {
        let id = trim(session.agentId)
        guard !id.isEmpty, trim(session.channelId).isEmpty, session.isDirectDM || session.isSubchat,
              agents.contains(where: { $0.id == id && $0.disabled != true }) else { return nil }
        return id
    }

    /// Reuse even a hidden placeholder. Prefer history when older accounts have multiple mains.
    static func existingDirect(agentId: String, sessions: [ChatSession]) -> ChatSession? {
        sessions.filter {
            trim($0.agentId) == agentId && trim($0.channelId).isEmpty && $0.isDirectDM
        }.sorted {
            if hasHistory($0) != hasHistory($1) { return hasHistory($0) }
            return isMoreRecent($0, than: $1)
        }.first
    }

    private static func trim(_ value: String?) -> String {
        value?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    private static func hasHistory(_ session: ChatSession) -> Bool {
        !trim(session.lastMessageAt).isEmpty || !trim(session.lastSnippet).isEmpty
    }

    static func build(
        sessions: [ChatSession],
        meetings: [MeetingItem]
    ) -> ChatInbox {
        let sortedSessions = sessions.sorted { isMoreRecent($0, than: $1) }

        var pinnedSessions: [ChatSession] = []
        var unreadSessions: [ChatSession] = []
        var remainingSessions: [ChatSession] = []

        for session in sortedSessions {
            if session.isUnread == true {
                unreadSessions.append(session)
            } else if session.isPinned == true {
                pinnedSessions.append(session)
            } else {
                remainingSessions.append(session)
            }
        }

        var channelMap: [String: ChatSession] = [:]
        var subchatsByAgent: [String: [ChatSession]] = [:]
        var dmByAgent: [String: ChatSession] = [:]

        var agentIds: [String] = []
        var seen = Set<String>()
        for session in remainingSessions {
            let channelId = trim(session.channelId)
            if !channelId.isEmpty {
                if channelMap[channelId] == nil { channelMap[channelId] = session }
                continue
            }

            let agentId = trim(session.agentId)
            guard !agentId.isEmpty else { continue }
            // Custom threads are intentional even before the first message.
            guard session.isSubchat || (session.isDirectDM && hasHistory(session)) else { continue }
            if seen.insert(agentId).inserted { agentIds.append(agentId) }
            if session.isDirectDM && dmByAgent[agentId] == nil {
                dmByAgent[agentId] = session
            } else {
                subchatsByAgent[agentId, default: []].append(session)
            }
        }

        let channels = channelMap.values
            .sorted { isMoreRecent($0, than: $1) }
            .map { session in
                let name = (session.channelName ?? session.title ?? session.channelId ?? "channel")
                    .replacingOccurrences(of: "^#+", with: "", options: .regularExpression)
                return ChannelRow(
                    id: session.channelId ?? session.id,
                    name: name,
                    session: session
                )
            }

        let agentRows = agentIds.map { agentId in
            AgentRow(
                agentId: agentId,
                dmSession: dmByAgent[agentId],
                subchats: subchatsByAgent[agentId] ?? []
            )
        }

        let sortedMeetings = meetings.sorted {
            String($0.scheduledAt ?? "").localizedCompare(String($1.scheduledAt ?? "")) == .orderedDescending
        }

        return ChatInbox(
            channels: channels,
            agents: agentRows,
            meetings: sortedMeetings,
            pinned: pinnedSessions,
            unread: unreadSessions
        )
    }

    private static func isMoreRecent(_ a: ChatSession, than b: ChatSession) -> Bool {
        let left = recencyTimestamp(a), right = recencyTimestamp(b)
        return left == right ? a.id < b.id : left > right
    }

    private static func recencyTimestamp(_ session: ChatSession) -> String {
        let message = trim(session.lastMessageAt)
        return message.isEmpty ? (session.updatedAt ?? session.createdAt ?? "") : message
    }
}

enum ChatThreadTarget: Hashable {
    case session(ChatSession)
    case meeting(MeetingItem)
}
