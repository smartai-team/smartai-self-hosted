import XCTest
@testable import Smart_AI_Teams

@MainActor
final class ChatInboxTests: XCTestCase {
    private func chat(
        _ id: String, agent: String = "writer", mode: String? = "agent_main",
        channel: String? = nil, time: String? = nil, snippet: String? = nil,
        pinned: Bool = false, unread: Bool = false
    ) -> ChatSession {
        ChatSession(
            id: id, agentId: agent, title: "Existing title", sessionKey: nil,
            channelId: channel, channelName: nil, mode: mode,
            lastMessageAt: time, lastSnippet: snippet, updatedAt: "2026-12-18",
            createdAt: "2026-12-01", isPinned: pinned, isUnread: unread
        )
    }

    func testPickerIncludesUnusedAgentsButDoesNotPopulateInbox() {
        let agents = [
            AgentSummary(id: "writer", name: "Writer", sessionsCount: 5),
            AgentSummary(id: "paused", disabled: true),
            AgentSummary(id: "artist", name: "Artist"),
            AgentSummary(id: "writer"), AgentSummary(id: " ")
        ]
        XCTAssertEqual(ChatInbox.availableAgents(agents).map(\.id), ["artist", "writer"])
        let empty = chat("auto", time: "  ", snippet: "\n")
        XCTAssertTrue(ChatInbox.build(sessions: [empty], meetings: []).agents.isEmpty)
        XCTAssertEqual(ChatInbox.existingDirect(agentId: "writer", sessions: [empty]), empty)
    }

    func testMainHistoryIsOrderedByActivityAndIndependentOfRoster() {
        let old = chat("old", agent: "artist", mode: nil, time: "2026-12-10")
        let recent = chat("recent", agent: "paused", snippet: "Reply")
        let inbox = ChatInbox.build(sessions: [old, chat("unused"), recent], meetings: [])
        XCTAssertEqual(inbox.agents.map(\.agentId), ["paused", "artist"])
        XCTAssertEqual(inbox.agents.compactMap(\.dmSession), [recent, old])
    }

    func testPinnedAndUnreadAreNotDuplicatedAndCanBeReopened() {
        let pin = chat("pin", pinned: true)
        let unread = chat("new", agent: "artist", unread: true)
        let sessions = [pin, unread]
        let inbox = ChatInbox.build(sessions: sessions, meetings: [])
        XCTAssertEqual(inbox.pinned, [pin])
        XCTAssertEqual(inbox.unread, [unread])
        XCTAssertTrue(inbox.agents.isEmpty)
        XCTAssertEqual(ChatInbox.existingDirect(agentId: "writer", sessions: sessions), pin)
        XCTAssertEqual(ChatInbox.existingDirect(agentId: "artist", sessions: sessions), unread)
    }

    func testUnreadTakesPriorityUntilReadAndBothStatesOfferNewSubchat() {
        let agents = [AgentSummary(id: "writer")]
        let unread = chat("pin", pinned: true, unread: true)
        let read = chat("pin", pinned: true)
        let before = ChatInbox.build(sessions: [unread], meetings: [])
        XCTAssertEqual(before.unread, [unread])
        XCTAssertTrue(before.pinned.isEmpty)
        let after = ChatInbox.build(sessions: [read], meetings: [])
        XCTAssertEqual(after.pinned, [read])
        XCTAssertTrue(after.unread.isEmpty)
        for session in [unread, read] {
            XCTAssertEqual(ChatInbox.subchatAgent(for: session, agents: agents), "writer")
            XCTAssertNil(ChatInbox.subchatAgent(for: session, agents: [AgentSummary(id: "writer", disabled: true)]))
        }
        XCTAssertNil(ChatInbox.subchatAgent(for: chat("team", channel: "team"), agents: agents))
    }

    func testIntentionalSubchatsSurviveWithoutVisibleMain() {
        let first = chat("draft", mode: "custom")
        let older = chat("older", mode: "custom", time: "2026-12-02")
        let sessions = [older, chat("auto"), first]
        let inbox = ChatInbox.build(sessions: sessions, meetings: [])
        XCTAssertEqual(inbox.agents.map(\.agentId), ["writer"])
        XCTAssertNil(inbox.agents.first?.dmSession)
        XCTAssertEqual(inbox.agents.first?.subchats, [first, older])
        XCTAssertNil(ChatInbox.existingDirect(agentId: "writer", sessions: [older, first]))
    }

    func testPickerPrefersPopulatedMainAndKeepsOlderThreadsReachable() {
        let old = chat("old", time: "2026-12-01")
        let latest = chat("latest", time: "2026-12-02")
        let sessions = [chat("auto"), old, latest]
        let inbox = ChatInbox.build(sessions: sessions, meetings: [])
        XCTAssertEqual(inbox.agents.first?.dmSession, latest)
        XCTAssertEqual(inbox.agents.first?.subchats, [old])
        XCTAssertEqual(ChatInbox.existingDirect(agentId: "writer", sessions: sessions), latest)
    }

    func testUnnamedChannelAndMeetingStaySeparateFromDirectChats() throws {
        let channel = chat("channel", channel: "team", snippet: "Hello")
        let meeting = try JSONDecoder().decode(MeetingItem.self, from: Data(#"{"id":"sync","title":"Sync"}"#.utf8))
        let inbox = ChatInbox.build(sessions: [channel], meetings: [meeting])
        XCTAssertEqual(inbox.channels.map(\.id), ["team"])
        XCTAssertEqual(inbox.meetings, [meeting])
        XCTAssertTrue(inbox.agents.isEmpty)
        XCTAssertNil(ChatInbox.existingDirect(agentId: "writer", sessions: [channel]))
    }
}
