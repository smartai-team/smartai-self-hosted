#if targetEnvironment(macCatalyst)
import XCTest
@testable import Smart_AI_Teams

@MainActor
final class MacArtifactGalleryTests: XCTestCase {
    private func source(_ path: String = "", agent: String = "ops", kind: String = "doc", url: String = "") throws -> MacArtifactSource? {
        let data = try JSONEncoder().encode([
            "id": "item", "title": "Sample", "agentId": agent, "kind": kind, "path": path, "url": url
        ])
        return MacArtifactSource(try JSONDecoder().decode(ArtifactItem.self, from: data))
    }

    func testWebContainerBreakpoints() {
        XCTAssertEqual([575, 576, 895, 896, 1800].map { MacArtifactGallery.columns(for: CGFloat($0)) }, [1, 2, 2, 3, 3])
    }

    func testImageThumbnailUsesAuthorizedAgentAndEncodesPathAsOneValue() throws {
        let preview = try XCTUnwrap(source("media/Review & notes+final.png"))
        XCTAssertEqual(preview.request, "/api/fs/ops?op=thumb&w=640&p=media%2FReview%20%26%20notes%2Bfinal.png")
    }

    func testSiteFolderAndPreviewURLUseIndexFile() throws {
        let preview = try XCTUnwrap(source("weblab/launch/", kind: "site"))
        XCTAssertEqual(preview.request, "/api/fs/ops?op=raw&p=weblab%2Flaunch%2Findex.html")
        XCTAssertEqual(try source(kind: "site", url: "/api/fs/ops/preview/weblab/launch/")?.request, preview.request)
        XCTAssertEqual(try source("site/other.html")?.kind, .site)
    }

    func testMediaAndReadableDocuments() throws {
        XCTAssertEqual(try source("brief.md")?.kind, .text)
        XCTAssertEqual(try source("report.PDF")?.kind, .pdf)
        XCTAssertEqual(try source("recording.mp4")?.kind, .video)
        XCTAssertEqual(try source(url: "/api/fs/ops?op=raw&p=launch%2Fbrief.md")?.request, "/api/fs/ops?op=raw&p=launch%2Fbrief.md")
        XCTAssertNil(try source("archive.zip"))
    }

    func testExternalAndInvalidLocationsAreNotPreviewRequests() throws {
        XCTAssertNil(try source(url: "https://example.com/api/fs/ops?op=raw&p=x.md"))
        XCTAssertNil(try source(url: "/api/fs/other?op=raw&p=x.md"))
        XCTAssertNil(try source(url: "//example.com/api/fs/ops/preview/x.html"))
        XCTAssertNil(try source("https://example.com/x.png"))
        XCTAssertNil(try source("x.png", agent: "ops/other"))
        XCTAssertNil(try source("folder/../other.jpg"))
        XCTAssertNil(try source("folder/%2e%2e/other.md"))
    }
}
#endif
