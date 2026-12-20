#if targetEnvironment(macCatalyst)
import XCTest
import SwiftUI
import Vision
@testable import Smart_AI_Teams

/// Reproduce sidebar navigation before the workspace feature flags arrive.
@MainActor
final class MacStudioStartupTests: XCTestCase {
    @Observable final class Access {
        var ready = false
    }

    private struct DelayedStudio: View {
        let access: Access
        let scope: SATWorkspaceScope
        let imagine: Bool
        var body: some View {
            let ready = access.ready
            if imagine {
                ImagineStudioView(scope: scope, canUse: { ready }, onDenied: { XCTFail("Unexpected denial") })
            } else {
                BuildStudioView(scope: scope, canUse: { ready }, onDenied: { XCTFail("Unexpected denial") })
            }
        }
    }

    func testSlowListCannotDropNewReceiptOrUndoCompletedPoll() {
        func job(_ id: String, _ status: String) -> SATImagineJob {
            SATImagineJob(id: id, status: status, modelId: "demo", prompt: "test", aspectRatio: "1:1",
                          durationSec: nil, resolution: nil, createdAt: "", mimeType: nil, error: nil)
        }
        let running = job("existing", "running")
        let done = job("existing", "completed")
        let new = job("new", "queued")
        let history = job("older", "completed")
        let result = ImagineStudioView.reconcile(previous: [running], current: [new, done],
                                                 fetched: [running, history])
        XCTAssertEqual(result, [new, done, history])
        let next = ImagineStudioView.reconcile(previous: result, current: result,
                                               fetched: [job("new", "completed"), running, history])
        XCTAssertTrue(ImagineStudioView.reconcile(previous: [running], current: [running], fetched: []).isEmpty)
        XCTAssertEqual(next.count, 3)
        XCTAssertFalse(next.contains(where: \.pending))
    }

    func testDelayedGrantStartsBothMountedStudios() async throws {
        for imagine in [false, true] {
            let session = AppSession()
            session.enterPreviewMode()
            let access = Access()
            let scope = SATWorkspaceScope(session: session)
            let host = UIHostingController(rootView: DelayedStudio(access: access, scope: scope, imagine: imagine)
                .environment(session).environment(\.satTheme, SATTheme()))
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 930, height: 770))
            window.rootViewController = host
            window.makeKeyAndVisible()
            defer { window.isHidden = true; window.rootViewController = nil }
            try await Task.sleep(for: .milliseconds(170))
            access.ready = true
            try await Task.sleep(for: .milliseconds(900))
            host.view.layoutIfNeeded()
            if imagine {
                let library = SATImagineWorkspaceMemory.library(scope)
                XCTAssertTrue(library.assets.contains { $0.id == "demo-cast" })
            } else {
                let image = UIGraphicsImageRenderer(bounds: host.view.bounds).image { _ in
                    host.view.drawHierarchy(in: host.view.bounds, afterScreenUpdates: true)
                }
                let request = VNRecognizeTextRequest()
                try VNImageRequestHandler(cgImage: XCTUnwrap(image.cgImage)).perform([request])
                let visible = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " ")
                XCTAssertTrue(visible.localizedCaseInsensitiveContains("Launch page"), "Build must show project data after access arrives")
            }
        }
    }
}
#endif
