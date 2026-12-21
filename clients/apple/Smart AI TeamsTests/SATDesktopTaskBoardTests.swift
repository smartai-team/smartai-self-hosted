#if targetEnvironment(macCatalyst)
import XCTest
@testable import Smart_AI_Teams

@MainActor
final class SATDesktopTaskBoardTests: XCTestCase {
    private func requiredWidth(_ count: Int, in width: CGFloat) -> CGFloat {
        let card = SATDesktopTaskBoardLayout.columnWidth(in: width)
        return 2 * SATDesktopTaskBoardLayout.inset + CGFloat(count) * card
            + CGFloat(count - 1) * SATDesktopTaskBoardLayout.gap
    }

    func testResizingRevealsMultipleCompleteColumnsInWebOrder() {
        XCTAssertEqual(Array(SATDisplayColumn.allCases.prefix(3)), [.to_do, .blocked, .in_progress])
        let sizes: [(CGFloat, Int)] = [(600, 2), (880, 3), (1200, 4), (1440, 5), (1750, 6)]
        for (width, count) in sizes {
            XCTAssertLessThanOrEqual(requiredWidth(count, in: width), width + 0.01)
        }
    }

    func testNarrowPaneScrollsAndWidePaneFillsSpace() {
        XCTAssertGreaterThanOrEqual(SATDesktopTaskBoardLayout.columnWidth(in: 220), 260)
        XCTAssertLessThan(SATDesktopTaskBoardLayout.columnWidth(in: 500), 500)
        XCTAssertEqual(requiredWidth(SATDisplayColumn.allCases.count, in: 2200), 2200, accuracy: 0.01)
    }
}
#endif
