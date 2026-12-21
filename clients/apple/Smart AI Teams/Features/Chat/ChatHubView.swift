import SwiftUI

struct ChatHubView: View {
    var desktopSection: SATChatStudioSection? = nil
    @Environment(AppSession.self) private var session
    var body: some View {
        let scope = SATWorkspaceScope(session: session)
        ChatWorkspaceView(scope: scope, desktopSection: desktopSection).id(scope)
    }
}

private struct ChatWorkspaceView: View {
    #if targetEnvironment(macCatalyst)
    @Environment(MacWorkspaceHistory.self) private var history: MacWorkspaceHistory?
    #endif
    let scope: SATWorkspaceScope
    let desktopSection: SATChatStudioSection?
    @Environment(\.scenePhase) private var scenePhase
    @State private var selectedStudio: SATChatStudioSection = .chat
    @State private var featureAccess: PlatformFeatureAccess?
    @State private var accessError: String?
    @State private var accessRequest = UUID()
    @State private var previewAccessLoads = 0
    @Environment(AppSession.self) private var session
    @Environment(\.satTheme) private var theme
    @State private var path: [ChatThreadTarget] = []
    @State private var sessions: [ChatSession] = []
    @State private var agents: [AgentSummary] = []
    @State private var meetings: [MeetingItem] = []
    @State private var loading = true
    @State private var error: String?
    @State private var expandedAgents: Set<String> = []
    @State private var collapsedSections: Set<ChatHubSection> = []
    @State private var showNewChannel = false
    @State private var showNewMeeting = false
    @State private var subchatAgentId: SubchatAgentTarget?

    @State private var showDirectPicker = false
    @State private var pickedAgentId: String?
    @State private var openingDirect = false

    var body: some View {
        NavigationStack(path: $path) {
            VStack(spacing: 0) {
                if desktopSection == nil {
                    SATPillTabStrip(options: SATChatStudioSection.available(featureAccess).map { SATSegmentOption($0, title: $0.title) }, selection: $selectedStudio)
                        .padding(.vertical, 8)
                        .accessibilityLabel("Chat sections")
                }
                if let accessError, (desktopSection ?? selectedStudio) == .chat {
                    HStack {
                        Text(accessError).font(.satCaption).foregroundStyle(theme.palette.textMuted)
                        Spacer()
                        Button("Retry") { Task { await loadFeatureAccess() } }
                    }.padding(.horizontal, 16).padding(.bottom, 8)
                }
                if let desktopSection, featureAccess != nil, !canUse(desktopSection) {
                    SATEmptyState(icon: "lock", title: "\(desktopSection.title) is unavailable", message: "This workspace does not have access to this studio.")
                } else {
                    switch desktopSection ?? selectedStudio {
                    case .chat: hub
                    case .imagine:
                        ImagineStudioView(scope: scope, canUse: { canUse(.imagine) }, onDenied: { revoke(.imagine) })
                            .opacity(canUse(.imagine) ? 1 : 0).allowsHitTesting(canUse(.imagine)).accessibilityHidden(!canUse(.imagine))
                            .overlay { if featureAccess == nil { SATStudioAccessPlaceholder() } }
                    case .build:
                        BuildStudioView(scope: scope, canUse: { canUse(.build) }, onDenied: { revoke(.build) })
                            .opacity(canUse(.build) ? 1 : 0).allowsHitTesting(canUse(.build)).accessibilityHidden(!canUse(.build))
                            .overlay { if featureAccess == nil { SATStudioAccessPlaceholder() } }
                    }
                }
            }
                .satWorkspaceNavigationBar()
                .environment(\.satStudioAccessError, accessError)
                .onReceive(NotificationCenter.default.publisher(for: .satStudioRefreshAccess)) { _ in Task { await loadFeatureAccess() } }
                .task(id: session.isShowingCachedWorkspace) { await loadFeatureAccess() }
                .onChange(of: scenePhase) { _, phase in if phase == .active { Task { await loadFeatureAccess() } } }
        .onReceive(NotificationCenter.default.publisher(for: .satOpenChatSession)) { note in
            selectedStudio = .chat
            guard let sessionId = note.userInfo?["sessionId"] as? String, !sessionId.isEmpty else { return }
            _ = SATAppNavigation.consumePendingChatSession()
            Task { await openSession(sessionId: sessionId) }
        }
        .onReceive(NotificationCenter.default.publisher(for: .satOpenAgentChat)) { note in
            selectedStudio = .chat
            guard let agentId = note.userInfo?["agentId"] as? String, !agentId.isEmpty else { return }
            if let sessionId = note.userInfo?["sessionId"] as? String,
               let existing = sessions.first(where: { $0.id == sessionId }) {
                openThread(.session(existing))
                return
            }
            Task { await openDirect(agentId: agentId) }
        }

                .navigationDestination(for: ChatThreadTarget.self) { target in
                    ChatThreadView(target: target)
                }
        }
        .satHidesFloatingTabBar(!path.isEmpty)
    }

    private func canUse(_ section: SATChatStudioSection) -> Bool {
        section.enabled(by: featureAccess) && scope == SATWorkspaceScope(session: session)
    }

    private func revoke(_ section: SATChatStudioSection) {
        if section == .imagine { featureAccess?.imagine = false }
        if section == .build { featureAccess?.build = false }
        selectedStudio = selectedStudio.resolved(featureAccess)
    }

    @MainActor
    private func loadFeatureAccess() async {
        let token = UUID(); accessRequest = token
        featureAccess = nil; accessError = nil
        guard !session.isShowingCachedWorkspace else {
            if (desktopSection ?? selectedStudio) != .chat { accessError = "Reconnect to open this studio." }
            return
        }
        guard scope == SATWorkspaceScope(session: session) else { return }
        if session.usePreviewData {
            let args = ProcessInfo.processInfo.arguments
            previewAccessLoads += 1
            if previewAccessLoads == 2, args.contains("--sat-preview-studios-revalidate-fails") {
                accessError = "Couldn’t check studio access."; return
            }
            if args.contains("--sat-preview-studios-unknown") {
                selectedStudio = .chat; accessError = "Couldn’t check studio access."; return
            }
            featureAccess = PlatformFeatureAccess(imagine: !args.contains("--sat-preview-imagine-disabled"), build: !args.contains("--sat-preview-build-disabled"))
            selectedStudio = selectedStudio.resolved(featureAccess)
            return
        }
        guard let api = session.makeTenantAPI() else { accessError = "Workspace not connected"; return }
        do {
            let response = try await api.fetchPlatformMe(usageDetail: false)
            guard !Task.isCancelled, token == accessRequest, scope == SATWorkspaceScope(session: session) else { return }
            guard response.ok, let access = response.featureAccess else { throw APIError.decode }
            featureAccess = access
            selectedStudio = selectedStudio.resolved(featureAccess)
        } catch {
            guard !Task.isCancelled, token == accessRequest, scope == SATWorkspaceScope(session: session) else { return }
            accessError = "Couldn’t check studio access."
        }
    }

    /// Push after the tap so a swipe-action menu cannot compare a second path type in the same gesture.
    private func openThread(_ target: ChatThreadTarget) {
        DispatchQueue.main.async {
            guard scope == SATWorkspaceScope(session: session) else { return }
            #if targetEnvironment(macCatalyst)
            if let history { history.open(.chat(target)); return }
            #endif
            path = [target]
        }
    }

    private var hub: some View {
        VStack(spacing: 0) {
            Group {
                if loading && sessions.isEmpty && agents.isEmpty && meetings.isEmpty {
                    SATShimmerStack(rows: 6).padding(.top, 4)
                } else if let error, sessions.isEmpty && agents.isEmpty && meetings.isEmpty {
                    SATEmptyState(
                        icon: "wifi.exclamationmark",
                        title: "Chat unavailable",
                        message: error,
                        actionTitle: "Retry",
                        action: { Task { await reload() } }
                    )
                } else {
                    VStack(spacing: 8) {
                        if let error {
                            HStack {
                                Text(error).font(.caption).foregroundStyle(theme.palette.textMuted)
                                Spacer()
                                Button("Retry") { Task { await reload() } }.font(.caption)
                            }.padding(.horizontal, 16)
                        }
                        inboxList
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .refreshable { await reload(forceProfiles: true) }
        .onChange(of: session.isShowingCachedWorkspace) { wasCached, cached in
            if wasCached && !cached { Task { await reload() } }
        }
        .task {
            await reload()
            if let sessionId = SATAppNavigation.consumePendingChatSession() {
                await openSession(sessionId: sessionId)
            }
        }
        .sheet(isPresented: $showDirectPicker, onDismiss: {
            guard let id = pickedAgentId else { return }
            pickedAgentId = nil
            guard ChatInbox.availableAgents(agents).contains(where: { $0.id == id }) else { return }
            Task { await openDirect(agentId: id) }
        }) {
            DirectChatPicker(agents: ChatInbox.availableAgents(agents)) { id in
                pickedAgentId = id
                showDirectPicker = false
            }
            .satModalEnvironments(session: session, theme: theme)
        }
        .sheet(isPresented: $showNewChannel) {
            NewChannelSheet(agents: agents) { created in
                upsertSession(created)
                openThread(.session(created))
            }
            .satModalEnvironments(session: session, theme: theme)
        }
        .sheet(isPresented: $showNewMeeting) {
            NewMeetingSheet(agents: agents) { created in
                upsertMeeting(created)
                openThread(.meeting(created))
            }
            .satModalEnvironments(session: session, theme: theme)
        }
        .sheet(item: $subchatAgentId) { target in
            NewSubchatSheet(agentId: target.agentId) { created in
                upsertSession(created)
                expandedAgents.insert(target.agentId)
                openThread(.session(created))
            }
            .satModalEnvironments(session: session, theme: theme)
        }
    }

    @ViewBuilder
    private var inboxList: some View {
        let inbox = ChatInbox.build(sessions: sessions, meetings: meetings)
        let canStart = !ChatInbox.availableAgents(agents).isEmpty
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 20) {
                if !inbox.pinned.isEmpty {
                    collapsibleSection(.pinned, title: "Pinned") {
                        ForEach(inbox.pinned) { session in
                            Button {
                                openThread(.session(session))
                            } label: {
                                sessionRow(session)
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                threadMenu(session)
                            }
                        }
                    }
                }

                if !inbox.unread.isEmpty {
                    collapsibleSection(.unread, title: "Unread") {
                        ForEach(inbox.unread) { session in
                            Button {
                                openThread(.session(session))
                            } label: {
                                sessionRow(session)
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                threadMenu(session)
                            }
                        }
                    }
                }

                collapsibleSection(
                    .channels,
                    title: "Channels",
                    trailingAction: { showNewChannel = true },
                    trailingIcon: "plus",
                    trailingAccessibilityLabel: "Create channel"
                ) {
                    if inbox.channels.isEmpty {
                        sectionEmpty("No channels yet. Create one for a shared team thread.")
                    } else {
                        ForEach(inbox.channels) { row in
                            Button {
                                openThread(.session(row.session))
                            } label: {
                                channelRow(row)
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                threadMenu(row.session)
                            }
                        }
                    }
                }

                collapsibleSection(
                    .directAgents,
                    title: "Direct agents",
                    trailingAction: canStart ? { showDirectPicker = true } : nil,
                    trailingAccessibilityLabel: "Start a direct chat"
                ) {
                    if inbox.agents.isEmpty {
                        sectionEmpty(canStart ? "Tap + to start a chat with an agent." : "No conversations yet.")
                    }
                    ForEach(inbox.agents) { row in
                        agentSection(row)
                    }
                }

                collapsibleSection(
                    .meetings,
                    title: "Meetings",
                    trailingAction: { showNewMeeting = true },
                    trailingIcon: "plus",
                    trailingAccessibilityLabel: "Create meeting"
                ) {
                    if inbox.meetings.isEmpty {
                        sectionEmpty("No meetings yet. Tap + to schedule one with your agents.")
                    } else {
                        ForEach(inbox.meetings) { meeting in
                            Button {
                                openThread(.meeting(meeting))
                            } label: {
                                meetingRow(meeting)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
            .satFloatingTabBarContentInset(extra: 16)
        }
    }

    private func isSectionExpanded(_ section: ChatHubSection) -> Bool {
        !collapsedSections.contains(section)
    }

    private func toggleSection(_ section: ChatHubSection) {
        SATHaptics.selection()
        withAnimation(SATMotion.spring) {
            if collapsedSections.contains(section) {
                collapsedSections.remove(section)
            } else {
                collapsedSections.insert(section)
            }
        }
    }

    @ViewBuilder
    private func collapsibleSection<Content: View>(
        _ section: ChatHubSection,
        title: String,
        trailingAction: (() -> Void)? = nil,
        trailingIcon: String = "plus",
        trailingAccessibilityLabel: String? = nil,
        @ViewBuilder content: () -> Content
    ) -> some View {
        let expanded = isSectionExpanded(section)
        VStack(alignment: .leading, spacing: 10) {
            sectionHeader(
                title,
                section: section,
                expanded: expanded,
                trailingAction: trailingAction,
                trailingIcon: trailingIcon,
                trailingAccessibilityLabel: trailingAccessibilityLabel
            )
            if expanded {
                content()
            }
        }
    }

    @ViewBuilder
    private func sectionHeader(
        _ title: String,
        section: ChatHubSection,
        expanded: Bool,
        trailingAction: (() -> Void)? = nil,
        trailingIcon: String = "plus",
        trailingAccessibilityLabel: String? = nil
    ) -> some View {
        let p = theme.palette
        HStack(spacing: 8) {
            Button {
                toggleSection(section)
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: expanded ? "chevron.down" : "chevron.right")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(p.textMuted)
                        .frame(width: 14)
                    Text(title.uppercased())
                        .font(.satCaption2.weight(.bold))
                        .tracking(1.2)
                        .foregroundStyle(p.textMuted)
                }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(title)
            .accessibilityValue(expanded ? "Expanded" : "Collapsed")
            .accessibilityHint(expanded ? "Double tap to collapse" : "Double tap to expand")

            if let trailingAction {
                Button(action: trailingAction) {
                    Image(systemName: trailingIcon)
                        .font(.caption.weight(.bold))
                        .foregroundStyle(p.primaryStrong)
                        .frame(width: 28, height: 28)
                        .background(Circle().fill(p.primarySoft.opacity(0.7)))
                        .frame(minWidth: 44, minHeight: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(section == .directAgents && openingDirect)
                .accessibilityLabel(trailingAccessibilityLabel ?? "Add")
            }
        }
    }

    @ViewBuilder
    private func sectionEmpty(_ text: String) -> some View {
        Text(text)
            .font(.satCaption)
            .foregroundStyle(theme.palette.textMuted)
            .padding(.vertical, 4)
    }

    @ViewBuilder
    private func sessionRow(_ session: ChatSession) -> some View {
        let p = theme.palette
        HStack(spacing: 12) {
            Group {
                if let channelId = session.channelId, !channelId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    Text("#")
                        .font(.title3.weight(.bold))
                        .foregroundStyle(p.primaryStrong)
                } else {
                    agentAvatar(session.agentId ?? "main")
                }
            }
            .overlay(alignment: .topTrailing) {
                if session.isUnread == true {
                    Circle().fill(.orange).frame(width: 10, height: 10).accessibilityLabel("Unread")
                }
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(session.displayTitle(mainAgentName: agents.first(where: { $0.id == "main" })?.displayName ?? "Pip"))
                    .font(.satSubheadline.weight(.semibold))
                    .foregroundStyle(p.text)
                Text(session.subtitle)
                    .font(.satCaption2)
                    .foregroundStyle(p.textMuted)
                    .lineLimit(1)
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(p.textMuted)
        }
        .padding(14)
        .background(rowBackground)
    }

    @ViewBuilder
    private func channelRow(_ row: ChatInbox.ChannelRow) -> some View {
        let p = theme.palette
        HStack(spacing: 12) {
            Text("#")
                .font(.title3.weight(.bold))
                .foregroundStyle(p.primaryStrong)
            VStack(alignment: .leading, spacing: 4) {
                Text(row.name)
                    .font(.satSubheadline.weight(.semibold))
                    .foregroundStyle(p.text)
                Text(row.session.subtitle)
                    .font(.satCaption2)
                    .foregroundStyle(p.textMuted)
                    .lineLimit(1)
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(p.textMuted)
        }
        .padding(14)
        .background(rowBackground)
    }

    @ViewBuilder
    private func agentSection(_ row: ChatInbox.AgentRow) -> some View {
        let p = theme.palette
        let expanded = expandedAgents.contains(row.agentId)
        let enabled = agents.contains { $0.id == row.agentId && $0.disabled != true }
        let target = row.dmSession ?? (enabled ? nil : row.subchats.first)
        VStack(spacing: 6) {
            HStack(spacing: 8) {
                Button {
                    if let target {
                        openThread(.session(target))
                    } else {
                        Task { await openDirect(agentId: row.agentId) }
                    }
                } label: {
                    HStack(spacing: 12) {
                        agentAvatar(row.agentId)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(row.agentId == "main" ? agents.first(where: { $0.id == "main" })?.displayName ?? "Pip" : "@\(row.agentId)")
                                .font(.satSubheadline.weight(.semibold))
                                .foregroundStyle(p.text)
                            Text(target?.subtitle ?? "Start direct chat")
                                .font(.satCaption2)
                                .foregroundStyle(p.textMuted)
                                .lineLimit(1)
                        }
                        Spacer()
                    }
                }
                .buttonStyle(.plain)
                .contextMenu {
                    if let dm = row.dmSession {
                        pinAction(dm)
                    }
                }

                if !row.subchats.isEmpty {
                    Button {
                        toggleAgent(row.agentId)
                    } label: {
                        Image(systemName: expanded ? "chevron.down" : "chevron.right")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(p.textMuted)
                            .frame(width: 28, height: 28)
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Subchats with @\(row.agentId)")
                    .accessibilityValue(expanded ? "Expanded" : "Collapsed")
                }

                if enabled {
                    Button {
                        subchatAgentId = SubchatAgentTarget(agentId: row.agentId)
                    } label: {
                        Image(systemName: "plus")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(p.primaryStrong)
                            .frame(width: 28, height: 28)
                            .background(Circle().fill(p.primarySoft.opacity(0.7)))
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("New subchat with @\(row.agentId)")
                }
            }
            .padding(14)
            .background(rowBackground)

            if expanded {
                ForEach(row.subchats) { sub in
                    Button {
                        openThread(.session(sub))
                    } label: {
                        HStack(spacing: 10) {
                            Image(systemName: "bubble.left.and.bubble.right")
                                .font(.caption)
                                .foregroundStyle(p.primary)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(sub.displayTitle)
                                    .font(.satCaption.weight(.semibold))
                                    .foregroundStyle(p.text)
                                Text(sub.subtitle)
                                    .font(.satCaption2)
                                    .foregroundStyle(p.textMuted)
                                    .lineLimit(1)
                            }
                            Spacer()
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 10)
                        .padding(.leading, 12)
                    }
                    .buttonStyle(.plain)
                    .contextMenu {
                        if sub.isDirectDM { pinAction(sub) } else { threadMenu(sub) }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func meetingRow(_ meeting: MeetingItem) -> some View {
        let p = theme.palette
        HStack(spacing: 12) {
            Image(systemName: "person.3.fill")
                .font(.title3)
                .foregroundStyle(p.primary)
            VStack(alignment: .leading, spacing: 4) {
                Text(meeting.title)
                    .font(.satSubheadline.weight(.semibold))
                    .foregroundStyle(p.text)
                Text(meeting.displayStatus)
                    .font(.satCaption2)
                    .foregroundStyle(p.textMuted)
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(p.textMuted)
        }
        .padding(14)
        .background(rowBackground)
    }

    @ViewBuilder
    private func agentAvatar(_ agentId: String) -> some View {
        if let agent = agents.first(where: { $0.id.caseInsensitiveCompare(agentId) == .orderedSame }) {
            SATAgentAvatar(agent: agent, size: .large)
        } else {
            SATAgentAvatar(agentId: agentId, size: .large)
        }
    }

    private var rowBackground: some View {
        RoundedRectangle(cornerRadius: 18, style: .continuous)
            .fill(theme.palette.surface.opacity(0.92))
            .shadow(color: theme.palette.shadowSoft, radius: 8, y: 4)
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(theme.palette.border.opacity(0.35), lineWidth: 1)
            )
    }

    @ViewBuilder
    private func pinAction(_ session: ChatSession) -> some View {
        let pinned = session.isPinned == true
        Button {
            Task { await togglePin(session) }
        } label: {
            Label(pinned ? "Unpin" : "Pin", systemImage: pinned ? "pin.slash" : "pin")
        }
    }

    @ViewBuilder
    private func threadMenu(_ chat: ChatSession) -> some View {
        pinAction(chat)
        if chat.isUnread == true {
            Button {
                Task { await markRead(chat) }
            } label: {
                Label("Mark as read", systemImage: "envelope.open")
            }
        }
        if let id = ChatInbox.subchatAgent(for: chat, agents: agents) {
            Button {
                subchatAgentId = SubchatAgentTarget(agentId: id)
            } label: {
                Label("New subchat", systemImage: "plus")
            }
        }
        Button(role: .destructive) {
            Task { await deleteSession(chat) }
        } label: {
            Label("Delete", systemImage: "trash")
        }
    }

    private func toggleAgent(_ agentId: String) {
        if expandedAgents.contains(agentId) { expandedAgents.remove(agentId) }
        else { expandedAgents.insert(agentId) }
    }

    @MainActor
    private func openDirect(agentId: String) async {
        guard !openingDirect, scope == SATWorkspaceScope(session: session) else { return }
        if let existing = ChatInbox.existingDirect(agentId: agentId, sessions: sessions) {
            openThread(.session(existing))
            return
        }
        if session.usePreviewData {
            let dm = ChatSession(
                id: "dm-\(agentId)",
                agentId: agentId,
                title: "@\(agentId)",
                sessionKey: nil,
                channelId: nil,
                channelName: nil,
                mode: "agent_main",
                lastMessageAt: nil,
                lastSnippet: nil,
                updatedAt: nil,
                createdAt: nil,
                isPinned: nil,
                isUnread: nil
            )
            upsertSession(dm)
            openThread(.session(dm))
            return
        }
        guard let api = session.makeTenantAPI() else { return }
        openingDirect = true
        defer { openingDirect = false }
        do {
            let created = try await api.createChatSession(agentId: agentId, mode: "agent_main")
            guard scope == SATWorkspaceScope(session: session) else { return }
            upsertSession(created)
            openThread(.session(created))
        } catch let err {
            error = UserFacingError.message(for: err)
        }
    }

    @MainActor
    private func reload(forceProfiles: Bool = false) async {
        loading = true
        error = nil
        defer { loading = false }
        if session.usePreviewData {
            sessions = PreviewData.sessions
            agents = PreviewData.agents
            meetings = PreviewData.meetings
            return
        }
        guard let api = session.makeTenantAPI() else {
            error = "Workspace not connected"
            return
        }
        if let cached = api.cachedChatSessions() {
            sessions = cached
            loading = false
        }
        do {
            async let s = api.fetchChatSessions()
            async let a = api.fetchAgents(forceProfileRefresh: forceProfiles)
            async let m = api.fetchMeetings()
            sessions = try await s
            agents = try await a
            meetings = try await m
        } catch is CancellationError {
            // Retain the newer profile/list state when an older load is superseded.
        } catch let err {
            error = UserFacingError.message(for: err)
        }
    }

    @MainActor
    private func openSession(sessionId: String) async {
        func show(_ chatSession: ChatSession) {
            openThread(.session(chatSession))
        }

        if let existing = sessions.first(where: { $0.id == sessionId }) {
            show(existing)
            return
        }

        if session.usePreviewData {
            return
        }

        guard let api = session.makeTenantAPI() else { return }
        do {
            let detail = try await api.fetchChatSession(id: sessionId)
            upsertSession(detail.session)
            show(detail.session)
        } catch let err {
            error = UserFacingError.message(for: err)
        }
    }

    private func upsertSession(_ session: ChatSession) {
        if let idx = sessions.firstIndex(where: { $0.id == session.id }) {
            sessions[idx] = session
        } else {
            sessions.insert(session, at: 0)
        }
    }

    private func upsertMeeting(_ meeting: MeetingItem) {
        if let idx = meetings.firstIndex(where: { $0.id == meeting.id }) {
            meetings[idx] = meeting
        } else {
            meetings.insert(meeting, at: 0)
        }
        collapsedSections.remove(.meetings)
    }

    @MainActor
    private func markRead(_ chat: ChatSession) async {
        guard scope == SATWorkspaceScope(session: session), let api = session.makeTenantAPI() else { return }
        do {
            let updated = try await api.patchChatSession(id: chat.id, isUnread: false)
            guard scope == SATWorkspaceScope(session: session), updated.id == chat.id else { return }
            withAnimation(SATMotion.springSnappy) { upsertSession(updated) }
            SATHaptics.success()
        } catch {
            guard scope == SATWorkspaceScope(session: session) else { return }
            self.error = "Couldn’t mark as read. \(UserFacingError.message(for: error))"
            SATHaptics.error()
        }
    }

    @MainActor
    private func togglePin(_ sessionToPin: ChatSession) async {
        guard scope == SATWorkspaceScope(session: session), let api = session.makeTenantAPI() else { return }
        let current = sessionToPin.isPinned ?? false
        do {
            let updated = try await api.patchChatSession(id: sessionToPin.id, isPinned: !current)
            guard scope == SATWorkspaceScope(session: session) else { return }
            withAnimation(SATMotion.springSnappy) {
                upsertSession(updated)
            }
            SATHaptics.success()
        } catch {
            guard scope == SATWorkspaceScope(session: session) else { return }
            self.error = "Failed to pin: \(UserFacingError.message(for: error))"
            SATHaptics.error()
        }
    }

    @MainActor
    private func deleteSession(_ sessionToDelete: ChatSession) async {
        guard scope == SATWorkspaceScope(session: session), let api = session.makeTenantAPI() else { return }
        do {
            try await api.deleteChatSession(id: sessionToDelete.id)
            guard scope == SATWorkspaceScope(session: session) else { return }
            withAnimation(SATMotion.easeOut) {
                sessions.removeAll { $0.id == sessionToDelete.id }
            }
            SATHaptics.success()
        } catch {
            guard scope == SATWorkspaceScope(session: session) else { return }
            self.error = "Failed to delete: \(UserFacingError.message(for: error))"
            SATHaptics.error()
        }
    }
}

struct DirectChatPicker: View {
    let agents: [AgentSummary]
    let onPick: (String) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.satTheme) private var theme
    @State private var query = ""

    private var matches: [AgentSummary] {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        return agents.filter {
            term.isEmpty || $0.displayName.localizedCaseInsensitiveContains(term)
                || "@\($0.id)".localizedCaseInsensitiveContains(term)
        }
    }

    var body: some View {
        let results = matches
        VStack(spacing: 0) {
            Text("New chat")
                .font(.headline)
                .frame(maxWidth: .infinity, minHeight: 52)
                .overlay(alignment: .leading) {
                    Button { dismiss() } label: {
                        Image(systemName: "xmark")
                            .font(.body.weight(.semibold))
                            .frame(width: 44, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Close")
                    .keyboardShortcut(.cancelAction)
                }
                .padding(.horizontal, 8)
            HStack(alignment: .center, spacing: 9) {
                Image(systemName: "magnifyingglass").foregroundStyle(theme.palette.textMuted)
                    .accessibilityHidden(true)
                TextField("Search agents", text: $query)
                    .textFieldStyle(.plain)
                    .autocorrectionDisabled()
                    .textInputAutocapitalization(.never)
                    .frame(minHeight: 40)
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill").frame(width: 32, height: 40)
                    }
                    .buttonStyle(.plain).accessibilityLabel("Clear search")
                }
            }
            .font(.body)
            .padding(.horizontal, 12)
            .background(theme.palette.surfaceMuted, in: RoundedRectangle(cornerRadius: 12))
            .padding(.horizontal, 18)
            .padding(.bottom, 8)
            List(results) { agent in
                Button { onPick(agent.id) } label: {
                    HStack(spacing: 12) {
                        SATAgentAvatar(agent: agent, size: .large)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(agent.displayName).font(.satSubheadline.weight(.semibold))
                                .foregroundStyle(theme.palette.text)
                            Text("@\(agent.id)").font(.satCaption2)
                                .foregroundStyle(theme.palette.textMuted)
                        }
                        Spacer()
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .listRowBackground(theme.palette.surface)
            }
            .overlay { if results.isEmpty { ContentUnavailableView.search(text: query) } }
            .scrollContentBackground(.hidden)
        }
        .foregroundStyle(theme.palette.text)
        .background(theme.palette.surface)
    }
}

private enum ChatHubSection: Hashable {
    case pinned
    case unread
    case channels
    case directAgents
    case meetings
}

private struct SubchatAgentTarget: Identifiable {
    let agentId: String
    var id: String { agentId }
}
