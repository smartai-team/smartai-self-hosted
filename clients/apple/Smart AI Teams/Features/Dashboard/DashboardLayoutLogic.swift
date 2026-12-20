import Foundation

enum DashboardLayoutLogic {
    private static let powerOverviewRows = 5

    static func resolveLayout(_ raw: [HomeLayoutItem], layoutVersion: Int?) -> [HomeLayoutItem] {
        let version = layoutVersion ?? 1
        let items = raw.isEmpty ? DashboardDefaultLayout.items : raw
        if version >= DashboardDefaultLayout.layoutVersion {
            return sortedForMobile(items)
        }
        return sortedForMobile(ensurePowerOverviewWidget(items))
    }

    static func sortedForMobile(_ items: [HomeLayoutItem]) -> [HomeLayoutItem] {
        items.sorted { lhs, rhs in
            if lhs.y != rhs.y { return lhs.y < rhs.y }
            return lhs.x < rhs.x
        }
    }

    static func bottomSpacing(for item: HomeLayoutItem) -> CGFloat {
        CGFloat(max(1, item.h)) * 10
    }

    static func isOfficeWidget(_ item: HomeLayoutItem) -> Bool {
        if item.widgetType == .officeView { return true }
        if item.widgetType == .link,
           item.payload?.embed == true,
           item.payload?.url?.trimmingCharacters(in: .whitespacesAndNewlines) == "/office" {
            return true
        }
        return false
    }

    static func isCompactMetricWidget(_ item: HomeLayoutItem) -> Bool {
        guard item.h <= 1 else { return false }
        switch item.widgetType {
        case .agentsCount, .tasks, .approvals, .notifications, .analytics:
            return true
        default:
            return false
        }
    }

    // Respect saved web rows and spans without shrinking widgets below their readable width.
    // This is display-only. Resizing a Mac window must never rewrite the shared layout.
    static func desktopRows(_ items: [HomeLayoutItem], width: CGFloat) -> [[HomeLayoutItem]] {
        var rows: [[HomeLayoutItem]] = []
        var row: [HomeLayoutItem] = []
        var used = 0
        for item in sortedForMobile(items) {
            let span = min(12, max(1, item.w))
            let minimum: CGFloat
            if item.type == "factory" {
                minimum = item.payload?.factoryWidget == "office" ? 480 : 300
            } else {
                switch item.widgetType {
                case .powerOverview: minimum = 640
                case .officeView, .recentTasks: minimum = 480
                case .activeAgents, .commandCenterBrief, .customPrompt, .analyticsChart: minimum = 320
                default: minimum = isCompactMetricWidget(item) ? 224 : 280
                }
            }
            let narrow = (width + 16) * CGFloat(span) / 12 - 16 < minimum
            let columns = narrow ? 12 : span
            if !row.isEmpty, row.first?.y != item.y || used + columns > 12 {
                rows.append(row)
                row = []
                used = 0
            }
            row.append(item)
            used += columns
        }
        if !row.isEmpty { rows.append(row) }
        return rows
    }

    enum GridSection: Identifiable {
        case kpiRow([HomeLayoutItem])
        case widget(HomeLayoutItem)

        var id: String {
            switch self {
            case .kpiRow(let items): "kpi-\(items.map(\.id).joined(separator: "-"))"
            case .widget(let item): item.id
            }
        }
    }

    static func gridSections(from items: [HomeLayoutItem]) -> [GridSection] {
        var sections: [GridSection] = []
        var kpiBuffer: [HomeLayoutItem] = []

        func flushKPI() {
            guard !kpiBuffer.isEmpty else { return }
            sections.append(.kpiRow(kpiBuffer))
            kpiBuffer = []
        }

        for item in items {
            if isCompactMetricWidget(item) {
                kpiBuffer.append(item)
            } else {
                flushKPI()
                sections.append(.widget(item))
            }
        }
        flushKPI()
        return sections
    }

    /// Legacy dashboards had a fixed launch brief above the grid.
    private static func ensurePowerOverviewWidget(_ items: [HomeLayoutItem]) -> [HomeLayoutItem] {
        if items.contains(where: { $0.widgetType == .powerOverview }) { return items }
        let shifted = items.map { item in
            HomeLayoutItem(
                i: item.i, x: item.x, y: item.y + powerOverviewRows, w: item.w, h: item.h,
                type: item.type, payload: item.payload
            )
        }
        let overview = HomeLayoutItem(
            i: "power_overview", x: 0, y: 0, w: 12, h: powerOverviewRows,
            type: HomeWidgetType.powerOverview.rawValue, payload: nil
        )
        return [overview] + shifted
    }
}
