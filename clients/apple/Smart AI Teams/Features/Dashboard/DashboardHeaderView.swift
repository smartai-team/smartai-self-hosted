import SwiftUI

struct DashboardHeaderView: View {
    @Environment(\.satTheme) private var theme
    @Bindable var model: DashboardViewModel
    var onSelectDashboard: (String) -> Void

    var body: some View {
        let p = theme.palette
        #if targetEnvironment(macCatalyst)
        HStack(spacing: 12) {
            Text(model.activeDashboard?.displayName ?? "Overview")
                .font(.title2.weight(.semibold)).foregroundStyle(p.text)
                .lineLimit(1).accessibilityAddTraits(.isHeader)
            if model.loadingLayout { ProgressView().controlSize(.small).accessibilityLabel("Loading layout") }
            Spacer(minLength: 0)
            if model.dashboards.count > 1 {
                Menu {
                    ForEach(model.dashboards) { dashboard in
                        Button { onSelectDashboard(dashboard.id) } label: {
                            if dashboard.id == model.activeDashboard?.id {
                                Label(dashboard.displayName, systemImage: "checkmark")
                            } else {
                                Text(dashboard.displayName)
                            }
                        }
                    }
                } label: {
                    Label("Switch dashboard", systemImage: "square.grid.2x2").labelStyle(.iconOnly)
                }
            }
            Picker("Filter widgets by date range", selection: $model.dateRange) {
                ForEach(DashboardDateRange.allCases) { range in Text("Last \(range.label)").tag(range) }
            }
            .labelsHidden().pickerStyle(.menu).fixedSize()
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 8)
        #else
        VStack(alignment: .leading, spacing: 12) {
            if model.dashboards.count > 1 {
                Menu {
                    ForEach(model.dashboards) { dashboard in
                        Button {
                            onSelectDashboard(dashboard.id)
                        } label: {
                            if dashboard.id == model.activeDashboard?.id {
                                Label(dashboard.displayName, systemImage: "checkmark")
                            } else {
                                Text(dashboard.displayName)
                            }
                        }
                    }
                } label: {
                    HStack(spacing: 6) {
                        Text(model.activeDashboard?.displayName ?? "Overview")
                            .font(.satSubheadline.weight(.semibold))
                            .foregroundStyle(p.text)
                        Image(systemName: "chevron.down")
                            .font(.caption2.weight(.bold))
                            .foregroundStyle(p.textMuted)
                    }
                }
                .accessibilityLabel("Switch dashboard")
            }

            if model.loadingLayout {
                Text("Loading layout…")
                    .font(.satSubheadline)
                    .foregroundStyle(p.textMuted)
            }

            SATSegmentedControl(
                options: DashboardDateRange.allCases.map {
                    SATSegmentOption($0, title: $0.shortLabel)
                },
                selection: $model.dateRange
            )
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .padding(.bottom, 6)
        #endif
    }
}
