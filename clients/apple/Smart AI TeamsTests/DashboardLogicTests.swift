import XCTest
@testable import Smart_AI_Teams

final class DashboardLogicTests: XCTestCase {
    func testSavedRosterIsCompleteAndHasNoPlaceholderAgents() {
        let agents = (0..<22).map { AgentSummary(id: "agent-\($0)", disabled: $0 == 21, connected: false) }
        XCTAssertEqual(DashboardLogic.theaterAgents(liveAgents: agents, workstream: nil, activeAgentId: "main").count, 21)
        XCTAssertTrue(DashboardLogic.theaterAgents(liveAgents: [], workstream: nil, activeAgentId: "main").isEmpty)
    }

    func testDesktopAttentionMatchesWebReasonsAndOrder() throws {
        let now = try XCTUnwrap(SATDateFormat.parseISO("2026-12-13T12:00:00Z"))
        let early = "2026-12-11T12:00:00Z"
        let tasks = [
            TaskItem(id: "blocked", title: "Blocked", status: "blocked", dueAt: "invalid"),
            TaskItem(id: "approval", title: "Review request", status: "needs_approval", dueAt: early),
            TaskItem(id: "late", title: "Follow up", status: "in_progress", dueAt: "2026-12-12T12:00:00Z"),
            TaskItem(id: "done", title: "Closed", status: "done", dueAt: early),
            TaskItem(id: "cancelled", title: "Cancelled", status: "cancelled", dueAt: early),
            TaskItem(id: "qa", title: "QA", status: "review"),
            TaskItem(id: "today", title: "On time", status: "assigned", dueAt: "2026-12-13T12:00:00Z")
        ]
        let items = DashboardLogic.attentionItems(tasks, now: now)
        XCTAssertEqual(items.map(\.id), ["approval", "late", "blocked"])
        XCTAssertEqual(items.map(\.reasons), [["Approval", "Overdue"], ["Overdue"], ["Blocked"]])
        XCTAssertNil(items.last?.due)
    }

    #if targetEnvironment(macCatalyst)
    @MainActor
    func testFactoryDashboardOnlyCountsReadyWorkAssignedToSelectedFactory() throws {
        func ticket(state: String?, points: Double? = 2, status: String = "assigned") -> SATFactoryTicket {
            SATFactoryTicket(id: "id", title: "Task", status: status, storyPoints: points, factoryIds: ["factory"],
                factoryRun: state.map { .init(factoryId: "factory", state: $0, cursor: 0, completion: nil) })
        }
        XCTAssertTrue(DashboardFactoryWidget.ready(ticket(state: nil), in: "factory"))
        XCTAssertTrue(DashboardFactoryWidget.ready(ticket(state: "ready", status: "in_progress"), in: nil))
        XCTAssertFalse(DashboardFactoryWidget.ready(ticket(state: nil), in: "other"))
        XCTAssertFalse(DashboardFactoryWidget.ready(ticket(state: nil, points: nil), in: nil))
        XCTAssertFalse(DashboardFactoryWidget.ready(ticket(state: "running"), in: nil))
        XCTAssertFalse(DashboardFactoryWidget.ready(ticket(state: "needs_attention"), in: nil))
        XCTAssertFalse(DashboardFactoryWidget.ready(ticket(state: nil, status: "done"), in: nil))
        let raw = #"{"factoryId":"factory","state":"complete","cursor":1,"completion":"automatic","finishedAt":"2026-12-19T11:11:00Z"}"#
        let run = try JSONDecoder().decode(SATFactoryTicket.Run.self, from: Data(raw.utf8))
        XCTAssertEqual(run.finishedAt, "2026-12-19T11:11:00Z")
    }
    #endif

    @MainActor
    func testWebChartStyleSurvivesDecodingWithoutChangingOlderDashboards() throws {
        let decoder = JSONDecoder()
        let bars = try decoder.decode(HomeLayoutPayload.self, from: Data(#"{"metricKey":"tasksCreated","chartStyle":"bars"}"#.utf8))
        XCTAssertEqual(bars.chartStyle, "bars")
        XCTAssertNil(try decoder.decode(HomeLayoutPayload.self, from: Data("{}".utf8)).chartStyle)
    }

    func testDesktopRowsFollowSavedOrderAndWrapWithoutLosingWidgets() {
        let a = HomeLayoutItem(i: "a", x: 0, y: 0, w: 6, h: 3, type: "active_agents", payload: nil)
        let b = HomeLayoutItem(i: "b", x: 6, y: 0, w: 6, h: 3, type: "recent_tasks", payload: nil)
        let c = HomeLayoutItem(i: "c", x: 0, y: 3, w: 12, h: 5, type: "power_overview", payload: nil)
        XCTAssertEqual(DashboardLayoutLogic.desktopRows([b, c, a], width: 1100), [[a, b], [c]])
        XCTAssertEqual(DashboardLayoutLogic.desktopRows([b, c, a], width: 520), [[a], [b], [c]])
    }

    func testWeeklyCompletionsPreferStatusHistory() throws {
        let now = try XCTUnwrap(SATDateFormat.parseISO("2026-12-13T12:00:00Z"))
        let tasks = [
            TaskItem(id: "1", title: "Edited", status: "done", updatedAt: "2026-12-12T12:00:00Z",
                history: [.init(createdAt: "2026-12-06T12:00:00Z", changes: [.init(field: "status", to: ["done"])])]),
            TaskItem(id: "2", title: "Legacy", status: "done", updatedAt: "2026-12-12T12:00:00Z"),
            TaskItem(id: "3", title: "Missing", status: "done"),
            TaskItem(id: "4", title: "Open", status: "blocked")
        ]
        let result = DashboardLogic.weeklyCompletions(tasks, now: now)
        XCTAssertEqual(result.current, 1)
        XCTAssertEqual(result.previous, 1)
        XCTAssertEqual(result.missing, 1)
        XCTAssertEqual(result.estimated, 1)
    }

    func testTheaterAgentsUsesAgentDisplayNames() {
        let agents = [
            AgentSummary(id: "main", name: "Jordan", emoji: nil, role: "Coordinator", disabled: false, connected: true),
            AgentSummary(id: "researcher", name: "Scout", emoji: nil, role: "Analyst", disabled: false, connected: true),
            AgentSummary(id: "operator", name: "Builder", emoji: nil, role: "Operator", disabled: false, connected: true),
        ]

        let theater = DashboardLogic.theaterAgents(
            liveAgents: agents,
            workstream: nil,
            activeAgentId: "main"
        )

        XCTAssertEqual(theater.map(\.role), ["Jordan", "Scout", "Builder"])
    }

    func testAgentDisplayNameFallsBackToId() {
        let agents = [
            AgentSummary(id: "main", name: "Jordan", emoji: nil, role: nil, disabled: false, connected: true),
        ]

        XCTAssertEqual(DashboardLogic.agentDisplayName(for: "researcher", in: agents), "researcher")
    }
}
