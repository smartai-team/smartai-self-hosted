#if targetEnvironment(macCatalyst)
import XCTest
@testable import Smart_AI_Teams

final class MacImagineTemplatesTests: XCTestCase {
    func testWebCatalogHasEveryModeAndCover() {
        for (mode, count) in [(MacImagineMode.image, 84), (.video, 8), (.faceless, 8)] {
            let rows = MacImagineTemplate.matching(mode, query: "")
            XCTAssertEqual(rows.count, count)
            XCTAssertEqual(Set(rows.map(\.id)).count, count)
            for row in rows {
                XCTAssertNotNil(MacImagineTemplate.thumbnail(row.id), row.id)
                XCTAssertFalse(row.prompt.isEmpty)
            }
        }
    }

    func testSearchUsesAllTermsAndTheSelectedMode() {
        XCTAssertEqual(MacImagineTemplate.matching(.image, query: " Identity   sheet CHARACTER ").first?.id, "character-sheet")
        XCTAssertEqual(MacImagineTemplate.matching(.faceless, query: "Illustrated explainer").first?.id, "graphic-explainer")
        XCTAssertTrue(MacImagineTemplate.matching(.video, query: "Illustrated explainer").isEmpty)
    }
}
#endif
