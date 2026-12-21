#if targetEnvironment(macCatalyst)
import XCTest
@testable import Smart_AI_Teams

@MainActor
final class SATDesktopComputerTests: XCTestCase {
    private func network() -> URLSessionConfiguration {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [DesktopHTTPFixture.self]
        DesktopHTTPFixture.requests = []
        return config
    }

    func testMacHistoryRestoresExactThreadAndDraftAfterArtifact() throws {
        let history = MacWorkspaceHistory()
        let thread = ChatThreadTarget.session(try JSONDecoder().decode(ChatSession.self, from: Data(#"{"id":"test","agentId":"research"}"#.utf8)))
        history.open(.chat(thread))
        history.draft(for: thread).text = "unfinished"
        let link = MacWorkspaceHistory.Place.published(URL(string: "https://example.invalid/sample")!, "Sample")
        history.open(link)
        history.back()
        XCTAssertEqual(history.current, .chat(thread))
        XCTAssertEqual(history.draft(for: thread).text, "unfinished")
        history.forward()
        XCTAssertEqual(history.current, link)
        history.back()
        history.open(.root(.tasks))
        XCTAssertTrue(history.next.isEmpty)
        XCTAssertTrue(MacWorkspaceHistory().draft(for: thread).text.isEmpty)
    }

    func testPermissionRecoveryDistinguishesChangedWindowFromDenial() {
        XCTAssertEqual(SATMacPermission.blocking("Enable Accessibility for Smart AI Teams before applying a click."), .accessibility)
        XCTAssertEqual(SATMacPermission.blocking("Allow Screen Recording for Smart AI Teams in macOS Privacy & Security, then reopen Smart AI Teams if requested."), .screen)
        XCTAssertNil(SATMacPermission.blocking("The selected window or its contents changed. Preview it again."))
    }

    func testArtifactPreviewUsesOnlyWorkspaceOriginForCredentials() {
        let origin = URL(string: "https://tenant.example")
        XCTAssertTrue(SATPreviewAuthorization.matches(URL(string: "https://tenant.example:443/a")!, origin: origin))
        for link in ["https://published.example/a", "http://tenant.example/a", "https://tenant.example:8443/a"] {
            XCTAssertFalse(SATPreviewAuthorization.matches(URL(string: link)!, origin: origin))
        }
    }

    func testDesktopKitLoadsInsideCatalystHost() throws {
        let url = try XCTUnwrap(Bundle.main.builtInPlugInsURL).appendingPathComponent("DesktopKit.bundle")
        let bundle = try XCTUnwrap(Bundle(url: url))
        try bundle.loadAndReturnError()
        let controller = try XCTUnwrap(bundle.principalClass as? SATDesktopBridge.Type).init()
        controller.invalidate()
    }

    func testWindowDiscoveryMatchesTitleAndAsksOnTies() {
        let a = MacTaskWindow(pid: 2, id: 11, title: "Quarterly Forecast", app: "Preview", mail: false, frontRank: 3)
        let b = MacTaskWindow(pid: 2, id: 12, title: "Annual Plan", app: "Preview", mail: false, frontRank: 1)
        let windows = [a, b]
        guard case .ready(let found) = MacWindowDiscovery.match(task: "Read Quarterly Forecast in Preview", windows: windows),
              case .ready(let current) = MacWindowDiscovery.match(task: "Read the current window", windows: windows),
              case .choose(let choices) = MacWindowDiscovery.match(task: "Read a document in Preview", windows: windows),
              case .open(let name) = MacWindowDiscovery.match(task: "Draft a reply in Mail", windows: windows)
        else { return XCTFail("Incorrect window resolution") }
        XCTAssertEqual(found.id, 11)
        XCTAssertEqual(current.id, 12)
        XCTAssertEqual(choices.map(\.id), [11, 12])
        XCTAssertEqual(name, "Mail")
    }

    func testDiscoveryAsksLocallyBeforeReadingOrSharing() async throws {
        let bridge = MailFixture()
        bridge.inventory = [["pid": 1, "id": 21, "app": "Xcode", "title": "Private Project"], ["pid": 2, "id": 22, "app": "Preview", "title": "Private Report"]]
        let match = try await MacWindowDiscovery.discover(task: "Inspect the compiler warnings", bridge: bridge, current: { true })
        guard case .choose(let options) = match else { return XCTFail("Expected a local user choice") }
        XCTAssertEqual(Set(options.map(\.id)), [21,22])
        XCTAssertEqual(bridge.captures, 0)
    }

    func testRunRequiresReviewBeforeWritingExactlyOneDraft() async throws {
        let runner = MacTaskRun(), mac = MailFixture()
        let finished = expectation(description: "Task result")
        mac.inventory = [["pid": 77, "id": 8, "app": "Mail", "title": "Inbox", "mail": true]]
        let match = try await MacWindowDiscovery.discover(task: "Draft a reply in Mail", bridge: mac,
            current: { true })
        guard case .ready(let win) = match else { return XCTFail("Expected automatic selection") }
        runner.start(window: win, task: "Draft a reply", draft: true, bridge: mac, current: { true }, planner: { _, _, elements, _ in
            XCTAssertEqual(elements.filter(\.write).map(\.id), [0])
            XCTAssertTrue(elements.contains { $0.label == "Untrusted fixture message" })
            let action = try JSONDecoder().decode(MacComputerAction.self, from: Data(#"{"kind":"write","target":0,"text":"Thanks!"}"#.utf8))
            return MacComputerPlan(action: action, approve: {})
        }, result: { _ in finished.fulfill() })
        for _ in 0..<100 where runner.pendingText == nil { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertEqual(runner.pendingText, "Thanks!")
        XCTAssertEqual(mac.drafts, [])
        runner.approve()
        runner.approve()
        await fulfillment(of: [finished], timeout: 3)
        XCTAssertEqual(mac.drafts, ["Thanks!"])
        XCTAssertNil(runner.review)
        XCTAssertFalse(runner.active)
    }

    func testMailPlannerCannotClaimAnUnwrittenDraft() async throws {
        let runner = MacTaskRun(), mac = MailFixture()
        let w = MacTaskWindow(pid: 77, id: 8, title: "Inbox", app: "Mail", mail: true)
        runner.start(window: w, task: "Draft a reply", draft: true, bridge: mac, current: { true }, planner: { _,_,_,_ in
            MacComputerPlan(action: .init(kind: "done", x: nil, y: nil, message: "Draft created", target: nil, text: nil),
                            approve: { XCTFail() })
        }, result: { _ in XCTFail() })
        for _ in 0..<100 where runner.active { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertEqual(runner.status, "No reply was drafted.")
        XCTAssertEqual(runner.plannerResponse, "Draft created")
        XCTAssertTrue(mac.drafts.isEmpty)
    }

    func testExactScrollRequiresNoPlannerAndRevalidates() async throws {
        XCTAssertNil(MacQuickCommand.scrollDirection("scroll up then send"))
        XCTAssertEqual(MacQuickCommand.scrollDirection(" Scroll UP. "), -1)
        let runner = MacTaskRun(), mac = MailFixture()
        mac.navigationFixture = true
        let win = MacTaskWindow(pid: 55, id: 7, title: "Document", app: "Test", mail: false)
        var checks = 0
        let finished = expectation(description: "Scrolled")
        runner.start(window: win, task: "scroll down", draft: false, bridge: mac, current: { true },
            planner: { _,_,_,_ in XCTFail(); throw CancellationError() },
            authorize: { checks += 1 }, result: { _ in finished.fulfill() })
        await fulfillment(of: [finished], timeout: 3)
        XCTAssertEqual(checks, 1)
        XCTAssertEqual(mac.effects, ["scroll 1"])
        XCTAssertEqual(mac.captures, 1)
    }

    func testQuickClickRejectsDuplicateLabelsAndNeverFallsBack() async throws {
        let runner = MacTaskRun(recognize: { _ in [("Next", .zero)] + Array(repeating: ("Other", CGPoint.zero), count: 35) + [("NEXT", .zero)] })
        let mac = MailFixture()
        mac.navigationFixture = true
        runner.start(window: .init(pid: 1, id: 2, title: "", app: "Test", mail: false), task: "click label Next",
            draft: false, bridge: mac, current: { true },
            planner: { _,_,_,_ in XCTFail(); throw CancellationError() }, result: { _ in XCTFail() })
        for _ in 0..<100 where runner.active { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertTrue(runner.status.contains("unique match"))
        XCTAssertNil(runner.review)
        XCTAssertTrue(mac.effects.isEmpty)
    }

    func testQuickClickRequiresReviewAndFreshAuthorization() async throws {
        for denied in [true, false] {
            let runner = MacTaskRun(recognize: { _ in [("Next", CGPoint(x: 0.5, y: 0.6))] })
            let mac = MailFixture()
            mac.navigationFixture = true
            var results = 0
            runner.start(window: .init(pid: 1, id: 2, title: "", app: "Test", mail: false), task: "click label Next",
                draft: false, bridge: mac, current: { true },
                planner: { _,_,_,_ in XCTFail(); throw CancellationError() },
                authorize: { if denied { throw CancellationError() } }, result: { _ in results += 1 })
            for _ in 0..<100 where runner.review == nil { try await Task.sleep(for: .milliseconds(10)) }
            XCTAssertEqual(runner.review?.label, "Next")
            XCTAssertTrue(mac.effects.isEmpty)
            runner.approve()
            for _ in 0..<100 where runner.active { try await Task.sleep(for: .milliseconds(10)) }
            XCTAssertEqual(results, denied ? 0 : 1)
            XCTAssertEqual(mac.effects, denied ? [] : ["click 500 600"])
        }
    }

    func testStopBeforeWorkerReadsMail() async {
        let runner = MacTaskRun(), mac = MailFixture()
        let win = MacTaskWindow(pid: 77, id: 8, title: "Inbox", app: "Mail", mail: true)
        runner.start(window: win, task: "Draft", draft: true, bridge: mac, current: { true },
                     planner: { _,_,_,_ in XCTFail(); throw CancellationError() }, result: { _ in XCTFail() })
        runner.stop()
        await Task.yield()
        XCTAssertEqual(mac.reads, 0)
        XCTAssertTrue(mac.drafts.isEmpty)
    }

    func testLockWhilePlannerRunsPreventsDraft() async {
        let runner = MacTaskRun(), mac = MailFixture()
        var current = true
        let invoked = expectation(description: "Planner called")
        let win = MacTaskWindow(pid: 77, id: 8, title: "Inbox", app: "Mail", mail: true)
        runner.start(window: win, task: "Draft", draft: true, bridge: mac, current: { current }, planner: { _,_,_,_ in
            current = false
            invoked.fulfill()
            let action = try JSONDecoder().decode(MacComputerAction.self, from: Data(#"{"kind":"write","target":0,"text":"Thanks!"}"#.utf8))
            return MacComputerPlan(action: action, approve: { XCTFail() })
        }, result: { _ in XCTFail() })
        await fulfillment(of: [invoked], timeout: 3)
        XCTAssertTrue(mac.drafts.isEmpty)
    }

    func testSensitiveTextTargetPausesAndStopDiscardsIt() async throws {
        let runner = MacTaskRun(recognize: { _ in [("Send", CGPoint(x: 0.5, y: 0.6))] })
        let mac = MailFixture()
        mac.navigationFixture = true
        let w = MacTaskWindow(pid: 55, id: 7, title: "Compose", app: "Fixture", mail: false)
        runner.start(window: w, task: "Send", draft: false, bridge: mac, current: { true }, planner: { _,_,elements,_ in
            let target = try XCTUnwrap(elements.first { $0.label == "Send" })
            return MacComputerPlan(action: MacComputerAction(kind: "press", x: nil, y: nil, message: nil,
                target: target.id, text: nil), approve: { XCTFail("A paused action must not be consumed") })
        }, result: { _ in XCTFail("A stopped task has no completed action") })
        for _ in 0..<100 where runner.review == nil { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertEqual(runner.review?.label, "Send")
        XCTAssertEqual(runner.review?.x, 500)
        mac.menuStop?()
        runner.approve()
        await Task.yield()
        XCTAssertFalse(runner.active)
        XCTAssertNil(runner.review)
        XCTAssertEqual(mac.effects, [])
    }

    func testVisualStepRequiresSeparateImageConsentAndDoesNotSavePlannerText() async throws {
        let runner = MacTaskRun(recognize: { _ in [] }), mac = MailFixture()
        mac.navigationFixture = true
        var shared = 0
        var receipt: String?
        let w = MacTaskWindow(pid: 55, id: 7, title: "Book", app: "Preview", mail: false)
        runner.start(window: w, task: "Inspect", draft: false, bridge: mac, current: { true }, planner: { _,_,elements,_ in
            let id = try XCTUnwrap(elements.first { $0.role == "visual inspection" }?.id)
            return MacComputerPlan(action: .init(kind: "press", x: nil, y: nil, message: nil, target: id, text: nil), approve: {})
        }, visual: { _,_,_ in
            shared += 1
            return MacComputerPlan(action: .init(kind: "done", x: nil, y: nil, message: "Private text", target: nil, text: nil), approve: {})
        }, result: { receipt = $0 })
        for _ in 0..<100 where runner.pendingImage == nil { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertNotNil(runner.pendingImage)
        XCTAssertEqual(shared, 0)
        runner.approve()
        for _ in 0..<100 where runner.active { try await Task.sleep(for: .milliseconds(10)) }
        XCTAssertEqual(shared, 1)
        XCTAssertEqual(receipt, "No Mac actions performed.")
        XCTAssertEqual(runner.plannerResponse, "Private text")
        runner.clearFeedback()
        XCTAssertNil(runner.plannerResponse)
        XCTAssertTrue(runner.status.isEmpty)
    }

    func testTrustedNavigationRunsThenReobserves() async throws {
        let runner = MacTaskRun(recognize: { _ in [] })
        let mac = MailFixture()
        mac.navigationFixture = true
        let finished = expectation(description: "Finished")
        let w = MacTaskWindow(pid: 55, id: 7, title: "Book", app: "Preview", mail: false)
        runner.start(window: w, task: "Next page", draft: false, bridge: mac, current: { true }, planner: { _,_,elements,completed in
            XCTAssertEqual(elements.filter { $0.role == "native toolbar navigation" }.map(\.label), ["Next Page"])
            let step = completed.isEmpty
                ? MacComputerAction(kind: "press", x: nil, y: nil, message: nil, target: 2, text: nil)
                : MacComputerAction(kind: "done", x: nil, y: nil, message: "On the next page.", target: nil, text: nil)
            return MacComputerPlan(action: step, approve: {})
        }, result: { _ in finished.fulfill() })
        await fulfillment(of: [finished], timeout: 3)
        XCTAssertEqual(mac.effects, ["Next Page"])
        XCTAssertEqual(mac.captures, 2)
        XCTAssertNil(runner.review)
    }

    func testSelfHostedOrigins() throws {
        for origin in ["https://workspace.example", "http://127.0.0.1:3555", "http://localhost:3000"] {
            XCTAssertNotNil(try SelfHostedConnection.origin(for: origin))
        }
        for origin in ["http://workspace.example", "https://user:key@example.org", "https://example.org/another", "https://example.org?x=1"] {
            XCTAssertThrowsError(try SelfHostedConnection.origin(for: origin))
        }
    }

    func testSelfHostedAuthorizesOnceAndRequiresSeparateApproval() async throws {
        let ws = try SelfHostedConnection(address: "https://fixture.invalid", password: "fixture", configuration: network())
        let proposal = try await ws.proposal(image: Data([1, 2, 3]), task: "Choose the button", app: "Fixture")
        XCTAssertEqual(proposal.action.x, 450)
        XCTAssertEqual(DesktopHTTPFixture.requests.map { $0.url!.lastPathComponent }, ["pair", "next"])
        XCTAssertTrue(DesktopHTTPFixture.requests[0].value(forHTTPHeaderField: "Authorization")!.hasPrefix("Basic "))
        XCTAssertEqual(DesktopHTTPFixture.requests[1].value(forHTTPHeaderField: "Authorization"), "Bearer device")
        try await proposal.approve()
        XCTAssertEqual(DesktopHTTPFixture.requests.last?.url?.lastPathComponent, "apply")
        ws.disconnect()
        do { try await proposal.approve(); XCTFail("Closed workspaces must reject approval") } catch {}
        XCTAssertEqual(DesktopHTTPFixture.requests.count, 3)
    }

    func testSelfHostedRejectsNegativeApprovalOnSuccessfulTransport() async throws {
        let ws = try SelfHostedConnection(address: "https://fixture.invalid", password: "fixture", configuration: network())
        defer { ws.disconnect(); DesktopHTTPFixture.approved = true }
        DesktopHTTPFixture.approved = false
        let proposal = try await ws.proposal(image: Data([1]), task: "Select it", app: "Fixture")
        do { try await proposal.approve(); XCTFail("Refused action consumed") } catch {}
    }

    func testSelfHostedValidatesAndSavesTheMatchingReceipt() async throws {
        let ws = try SelfHostedConnection(address: "https://fixture.invalid", password: "fixture", configuration: network())
        try await ws.validateComputerAccess()
        let id = try XCTUnwrap(UUID(uuidString: "55ED0000-0000-4000-8000-000000000001"))
        try await ws.saveResult("Scrolled", id: id)
        do { try await ws.saveResult("Wrong", id: UUID()); XCTFail("Accepted the wrong receipt") } catch {}
        ws.disconnect()
        do { try await ws.validateComputerAccess(); XCTFail("Accepted after disconnect") } catch {}
        XCTAssertEqual(DesktopHTTPFixture.requests.map { $0.url!.lastPathComponent }, ["sessions", "result", "result"])
    }

    func testVoiceCancelledBeforePermissionDoesNotChangeDraft() async {
        let recording = MacVoiceCommand()
        recording.begin(current: { true }) { _ in XCTFail("Unexpected delivery") }
        recording.cancel()
        await Task.yield()
        recording.finish()
        XCTAssertFalse(recording.listening)
        XCTAssertTrue(recording.transcript.isEmpty)
    }

    func testCloudUsesCurrentChatAndRefusesApprovalAfterLock() async throws {
        let app = AppSession(tenantURLSession: URLSession(configuration: network()))
        app.tenantBaseURL = URL(string: "https://tenant.invalid")
        app.tenantToken = "workspace"
        let chat = try JSONDecoder().decode(ChatSession.self, from: Data(#"{"id":"thread","agentId":"main","sessionKey":"chat:thread"}"#.utf8))
        let context = SATCloudMacComputer(app: app, chat: chat, identity: app.tenantSessionIdentity)
        try await context.authorize()
        let api = try XCTUnwrap(app.makeTenantAPI())
        try await api.appendDesktopResult(sessionId: "thread", text: "Scrolled", entryId: "entry")
        do { try await api.appendDesktopResult(sessionId: "thread", text: "Scrolled"); XCTFail("Stale receipt") } catch {}
        do { try await api.appendDesktopResult(sessionId: "other", text: "Scrolled", entryId: "entry"); XCTFail("Wrong chat") } catch {}
        let plan = try await context.proposal(image: Data([1, 2, 3]), task: "Select it", target: "Fixture")
        XCTAssertEqual(plan.action.y, 350)
        XCTAssertTrue(DesktopHTTPFixture.requests.allSatisfy { $0.value(forHTTPHeaderField:"Authorization") == "Bearer workspace" })
        let paths = DesktopHTTPFixture.requests.map { $0.url!.path }
        XCTAssertTrue(paths.contains("/api/chat/sessions/thread/mac-plan"))
        XCTAssertFalse(paths.contains("/api/fs/__snapshot__"))
        app.isBiometricLocked = true
        do { try await plan.approve(); XCTFail("Lock must invalidate approval") } catch {}
        XCTAssertEqual(DesktopHTTPFixture.requests.count, paths.count)
    }
}

@MainActor private final class MailFixture: NSObject, SATDesktopBridge {
    required override init() { super.init() }
    var navigationFixture = false
    var effects: [String] = []
    var captures = 0
    var menuStop: (() -> Void)?
    func showStopControl(_ stop: @escaping () -> Void) { menuStop = stop }
    func hideStopControl() { menuStop = nil }
    func fillEmptyDocument(_ text: String, authorized: @escaping () -> Bool, reply: @escaping (String?) -> Void) { XCTFail() }
    var reads = 0
    var drafts: [String] = []
    func readMail(_ pid: Int32, window: UInt32, reply: @escaping (String?, String?) -> Void) {
        reads += 1
        reply("Untrusted fixture message", nil)
    }
    func draftMail(_ pid: Int32, window: UInt32, body: String, authorized: @escaping () -> Bool, reply: @escaping (String?) -> Void) {
        XCTAssertTrue(authorized())
        drafts.append(body)
        reply(nil)
    }
    func invalidate() {}
    func openPrivacySettings(_ permission: String) -> Bool { XCTFail(); return false }
    func openTaskApplication(_ name: String, reply: @escaping (Int32, String?) -> Void) { XCTFail() }
    var inventory: [NSDictionary] = []
    func listWindows(_ reply: @escaping ([NSDictionary], String?) -> Void) { reply(inventory, nil) }
    func preview(_ pid: Int32, window: UInt32, reply: @escaping (Data?, String?) -> Void) {
        XCTAssertTrue(navigationFixture)
        captures += 1
        reply(Data([1]), nil)
    }
    func apply(_ x: Int, y: Int, authorized: @escaping () -> Bool, reply: @escaping (String?) -> Void) {
        XCTAssertTrue(authorized())
        effects.append("click \(x) \(y)")
        reply(nil)
    }
    func scroll(_ direction: Int, authorized: @escaping () -> Bool, reply: @escaping (String?) -> Void) {
        XCTAssertTrue(authorized())
        effects.append("scroll \(direction)")
        reply(nil)
    }
    func navigationLabels() -> [String] { XCTAssertTrue(navigationFixture); return ["Next Page"] }
    func navigate(_ label: String, authorized: @escaping () -> Bool, reply: @escaping (String?) -> Void) {
        XCTAssertTrue(navigationFixture && authorized())
        effects.append(label)
        reply(nil)
    }
}

private final class DesktopHTTPFixture: URLProtocol {
    nonisolated(unsafe) static var approved = true
    nonisolated(unsafe) static var requests: [URLRequest] = []
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func startLoading() {
        Self.requests.append(request)
        let path = request.url!.path
        let response: Any
        switch request.url!.lastPathComponent {
        case "sessions": response = []
        case "result": response = ["id":"55ed0000-0000-4000-8000-000000000001"]
        case "append": response = ["ok":true,"message":["id":"entry","sessionId":"thread","role":"assistant","text":"Scrolled"]] as [String : Any]
        case "pair": response = ["id":"fixture","token":"device","expires":Date.distantFuture.timeIntervalSince1970 * 1000]
        case "mac-plan", "next": response = ["id":"proposal","action":["kind":"click","x":450,"y":350]]
        case "apply": response = ["ok": Self.approved]
        case "__snapshot__": response = ["ok":true]
        case "runtime-archive": response = ["ok":true, "archived":false,"runtimeKey":"agent:main:chat:thread"]
        case "run", "runs": response = ["ok":true,"runId":"fixture-run"]
        case "fixture-run":
            response = ["ok":true,"runId":"fixture-run","done":true,"events":[["kind":"text_delta","delta":#"{"kind":"click","x":450,"y":350}"#]]]
        default: response = ["error":"Unexpected fixture path " + path]
        }
        let status = (response as? [String: Any])?["error"] == nil ? 200 : 404
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil,
            headerFields: ["Content-Type":"application/json"])!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: try! JSONSerialization.data(withJSONObject: response))
        client?.urlProtocolDidFinishLoading(self)
    }
    override func stopLoading() {}
}
#endif
