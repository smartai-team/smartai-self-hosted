#if targetEnvironment(macCatalyst)
import SwiftUI
import Charts

struct DashboardFactoryRead {
    let scope: SATFactorySessionScope
    let read: Int
    let data: SATFactoryWorkspace?
}

struct DashboardFactoryWidget: View {
    let workspace: SATFactoryWorkspace
    let item: HomeLayoutItem
    let model: DashboardViewModel
    let actions: DashboardNavigationActions

    private var selectedID: String? { item.payload?.factoryId }
    private var kind: String { item.payload?.factoryWidget ?? "metrics" }

    var body: some View {
        let factories = workspace.factories.filter { selectedID == nil || $0.id == selectedID }
        let ids = Set(factories.map(\.id))
        let tickets = workspace.tickets.filter { !ids.isDisjoint(with: $0.factoryIds) }
        let title = (selectedID != nil ? factories.first?.name : nil) ?? "Factory"
        VStack(alignment: .leading) {
            if selectedID != nil && factories.isEmpty {
                DashboardWidgetShell(title: "Factory") { Text("This factory is unavailable.") }
            } else if kind == "office" {
                DashboardOfficeWidget(model: model, actions: actions,
                    factoryPresence: presence(factories, tickets), factoryTitle: "\(title) · Office")
            } else {
                DashboardWidgetShell(title: "\(title) · \(kind.capitalized)") {
                    switch kind {
                    case "tasks":
                        if tickets.isEmpty { Text("No tasks assigned yet.") }
                        ForEach(tickets.sorted { !$0.isComplete && $1.isComplete }) { ticket in
                            Button { actions.onOpenTask(ticket.id) } label: {
                                HStack {
                                    Text(ticket.title).lineLimit(1)
                                    Spacer()
                                    Text(ticket.label(in: ticket.factoryIds.first(where: ids.contains) ?? ""))
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                            }.buttonStyle(.plain)
                        }
                    case "completions":
                        completions(tickets, ids: ids)
                    default:
                        Grid(alignment: .leading, horizontalSpacing: 24, verticalSpacing: 14) {
                            GridRow {
                                metric("Ready to run", tickets.filter { Self.ready($0, in: selectedID) }.count)
                                metric("In review", tickets.filter { ["review", "needs_approval"].contains($0.status) }.count)
                            }
                            GridRow {
                                metric("Needs attention", tickets.filter {
                                    $0.run(in: selectedID ?? $0.factoryIds.first ?? "")?.state == "needs_attention"
                                }.count)
                                metric("Done", tickets.filter(\.isComplete).count)
                            }
                        }
                    }
                }
            }
            Button("Open Factories") {
                NotificationCenter.default.post(name: .satSwitchMainTab, object: nil,
                    userInfo: [SATAppNavigation.tabKey: MainTabView.Tab.factories.rawValue])
            }
        }
    }

    static func ready(_ ticket: SATFactoryTicket, in selectedID: String?) -> Bool {
        guard let id = selectedID ?? ticket.factoryIds.first, ticket.factoryIds.contains(id),
              ticket.storyPoints != nil else { return false }
        if let run = ticket.run(in: id), run.state != "ready" { return false }
        return ["inbox", "assigned"].contains(ticket.status)
            || (ticket.status == "in_progress" && ticket.factoryRun != nil)
    }

    private func metric(_ title: String, _ count: Int) -> some View {
        VStack(alignment: .leading) {
            Text(title).font(.subheadline).foregroundStyle(.secondary)
            Text(count.formatted()).font(.title2.bold()).monospacedDigit()
        }
    }

    private func presence(_ factories: [SATFactory], _ tickets: [SATFactoryTicket]) -> [OfficeWidgetPresence] {
        let ids = Set(factories.flatMap { factory in
            [factory.overseer] + factory.steps.compactMap { factory.agent(for: $0) }
        }).intersection(workspace.agentIds)
        let active = tickets.compactMap { ticket -> TaskItem? in
            guard let run = ticket.factoryRun, run.state == "running",
                  let factory = factories.first(where: { $0.id == run.factoryId }),
                  factory.steps.indices.contains(run.cursor),
                  let id = factory.agent(for: factory.steps[run.cursor]), ids.contains(id) else { return nil }
            return TaskItem(id: ticket.id, title: ticket.title, status: "in_progress", assigneeIds: [id])
        }
        return OfficeWidgetLogic.buildPresence(
            agents: ids.sorted().map { id in model.agents.first { $0.id == id } ?? AgentSummary(id: id) },
            tasks: active, runningAgentIds: Set(active.flatMap { $0.assigneeIds ?? [] }), archetypeOverrides: [:])
    }

    private func completions(_ tickets: [SATFactoryTicket], ids: Set<String>) -> some View {
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: Date())
        let days = (-13...0).compactMap { calendar.date(byAdding: .day, value: $0, to: today) }
        let runs = tickets.compactMap { ticket -> (Date, Bool)? in
            guard ticket.isComplete, let run = ticket.factoryRun, run.state == "complete",
                  ids.contains(run.factoryId), let date = run.finishedAt.flatMap({ SATDateFormat.parseISO($0) }) else { return nil }
            let day = calendar.startOfDay(for: date)
            return days.contains(day) ? (day, run.completion == "automatic") : nil
        }
        let automatic = runs.filter { $0.1 }.count
        return VStack(alignment: .leading) {
            Text("Last 14 days · \(automatic) automatic · \(runs.count - automatic) reviewed").font(.caption)
            Chart(days, id: \.self) { day in
                ForEach([true, false], id: \.self) { auto in
                    BarMark(x: .value("Day", day, unit: .day),
                            y: .value("Completed", runs.filter { $0.0 == day && $0.1 == auto }.count))
                        .foregroundStyle(by: .value("Completion", auto ? "Automatic" : "Reviewed"))
                }
            }.frame(height: 150)
        }
    }
}
#endif
