import SwiftUI

struct DashboardWidgetView: View {
    let item: HomeLayoutItem
    @Bindable var model: DashboardViewModel
    let actions: DashboardNavigationActions
    var landingPageURL: URL?
    var workspaceName: String?

    var body: some View {
        Group {
            switch item.widgetType {
            case .powerOverview:
                DashboardLaunchBriefView(
                    model: model,
                    workspaceName: workspaceName,
                    landingPageURL: landingPageURL,
                    onChatMain: actions.onChatMain,
                    onOpenLanding: actions.onOpenLanding,
                    onBrowseArtifacts: actions.onBrowseArtifacts,
                    onOpenTasks: actions.onOpenTasks,
                    onOpenAgents: actions.onOpenAgents,
                    onOpenTask: actions.onOpenTask,
                    onChatAgent: actions.onChatAgent,
                    onOpenAgent: actions.onOpenAgent,
                    onPingAgent: actions.onPingAgent,
                    onOpenArtifact: actions.onOpenArtifact
                )
            case .link:
                DashboardLinkWidget(item: item) {
                    routeLink(item.payload?.url)
                }
            case .agentsCount:
                DashboardAgentsCountWidget(model: model, actions: actions)
            case .tasks:
                DashboardTasksWidget(model: model, actions: actions)
            case .approvals:
                DashboardApprovalsWidget(model: model, actions: actions)
            case .notifications:
                DashboardNotificationsWidget(model: model, actions: actions)
            case .analytics:
                DashboardAnalyticsMetricWidget(model: model, item: item, actions: actions)
            case .analyticsChart:
                DashboardAnalyticsChartWidget(model: model, item: item)
            case .activeAgents:
                DashboardActiveAgentsWidget(model: model, item: item, actions: actions)
            case .recentTasks:
                DashboardRecentTasksWidget(model: model, actions: actions)
            case .officeView:
                DashboardOfficeWidget(model: model, actions: actions)
            case .commandCenterBrief:
                DashboardAiBriefWidget(item: item, fallbackBrief: model.commandCenter?.brief)
            case .customPrompt:
                DashboardAiBriefWidget(item: item, fallbackBrief: item.payload?.customPrompt ?? model.commandCenter?.brief)
            case .businessOverview:
                if let kind = CommandCenterWidgetKind(widgetType: item.widgetType) {
                    DashboardCommandCenterWidget(model: model, kind: kind, action: actions.onOpenTasks)
                }
            case .publicPresence:
                if let kind = CommandCenterWidgetKind(widgetType: item.widgetType) {
                    DashboardCommandCenterWidget(model: model, kind: kind, action: actions.onBrowseArtifacts)
                }
            case .salesEngine, .growthEngine, .outreachEngine:
                if let kind = CommandCenterWidgetKind(widgetType: item.widgetType) {
                    DashboardCommandCenterWidget(model: model, kind: kind, action: actions.onOpenAgents)
                }
            case .teamActivity:
                if let kind = CommandCenterWidgetKind(widgetType: item.widgetType) {
                    DashboardCommandCenterWidget(model: model, kind: kind, action: actions.onOpenTasks)
                }
            }
        }
    }

    private func routeLink(_ raw: String?) {
        let path = String(raw ?? "/").trimmingCharacters(in: .whitespacesAndNewlines)
        switch path {
        case "/", "/chat": actions.onChatMain()
        case "/tasks": actions.onOpenTasks()
        case "/agents": actions.onOpenAgents()
        case "/artifacts": actions.onBrowseArtifacts()
        case "/alerts", "/notifications": actions.onOpenAlerts()
        default: actions.onOpenRoute(path)
        }
    }
}

struct DashboardWidgetGridView: View {
    @Bindable var model: DashboardViewModel
    let actions: DashboardNavigationActions
    var viewportWidth: CGFloat? = nil
    var landingPageURL: URL?
    var workspaceName: String?

    #if targetEnvironment(macCatalyst)
    private var desktopWidth: CGFloat { max(0, (viewportWidth ?? 0) - 32) }
    @Environment(AppSession.self) private var session
    @State private var factoryData: DashboardFactoryRead?

    private var factoryScope: SATFactorySessionScope? {
        let scope = SATFactorySessionScope(session: session)
        guard !model.loadingLayout, !session.isShowingCachedWorkspace, scope.isCurrent(in: session),
              model.layoutItems.contains(where: { $0.type == "factory" }) else { return nil }
        return scope
    }

    private func readFactories(_ scope: SATFactorySessionScope?) async {
        guard !Task.isCancelled, scope == factoryScope else { return }
        factoryData = nil
        guard let scope else { return }
        let read = session.beginFactoryRead()
        do {
            guard !scope.workspace.preview, let api = session.makeTenantAPI() else {
                factoryData = DashboardFactoryRead(scope: scope, read: read, data: nil)
                return
            }
            let response = try await api.fetchFactories()
            guard !Task.isCancelled, scope == factoryScope else { return }
            let allowed = session.confirmFactoryAccess(true, read: read)
            factoryData = DashboardFactoryRead(scope: scope, read: read, data: allowed ? response : nil)
        } catch {
            guard !Task.isCancelled, scope == factoryScope else { return }
            if SATFactoryAccess.isDenied(error) { session.confirmFactoryAccess(false, read: read) }
            factoryData = DashboardFactoryRead(scope: scope, read: read, data: nil)
        }
    }

    @ViewBuilder
    private func desktopWidget(_ item: HomeLayoutItem) -> some View {
        if item.type != "factory" {
            sectionView(.widget(item))
        } else if let scope = factoryScope, let factoryData, scope == factoryData.scope,
                  session.factoryAccess.allowed, factoryData.read > session.factoryAccess.deniedThrough,
                  let workspace = factoryData.data {
            DashboardFactoryWidget(workspace: workspace, item: item, model: model, actions: actions)
        } else if let scope = factoryScope, factoryData?.scope != scope {
            ProgressView("Loading Factory data")
        } else {
            DashboardWidgetShell(title: "Factory") { Text("Factory data is unavailable here.") }
        }
    }
    #endif

    private var sections: [DashboardLayoutLogic.GridSection] {
        DashboardLayoutLogic.gridSections(from: model.layoutItems)
    }

    var body: some View {
        #if targetEnvironment(macCatalyst)
        let rows = DashboardLayoutLogic.desktopRows(model.layoutItems, width: desktopWidth)
        VStack(spacing: 16) {
            // Attention is workspace-wide, even on a custom layout without a launch brief.
            if !model.tasks.isEmpty {
                TimelineView(.periodic(from: .now, by: 60)) { clock in
                    let items = DashboardLogic.attentionItems(model.tasks, now: clock.date)
                    if !items.isEmpty {
                        DashboardDesktopAttention(items: items, openTask: actions.onOpenTask)
                    }
                }
            }
            ForEach(rows, id: \.first?.id) { row in
                let spans = row.map { min(12, max(1, $0.w)) }
                let space = max(0, desktopWidth - 16 * CGFloat(row.count - 1))
                HStack(alignment: .top, spacing: 16) {
                    ForEach(row) { item in
                        let share = CGFloat(min(12, max(1, item.w))) / CGFloat(spans.reduce(0, +))
                        desktopWidget(item)
                            .frame(width: desktopWidth > 0 ? space * share : nil, alignment: .topLeading)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity)
        .task(id: factoryScope) { [factoryScope] in await readFactories(factoryScope) }
        #else
        LazyVStack(spacing: 0) {
            ForEach(Array(sections.enumerated()), id: \.element.id) { index, section in
                sectionView(section)
                    .satStaggeredAppear(index: min(index, 10))
                    .padding(.bottom, bottomSpacing(for: section))
            }
        }
        #endif
    }

    @ViewBuilder
    private func sectionView(_ section: DashboardLayoutLogic.GridSection) -> some View {
        switch section {
        case .kpiRow(let items):
            DashboardKPIRowView(model: model, items: items, actions: actions)
        case .widget(let item):
            DashboardWidgetView(
                item: item,
                model: model,
                actions: actions,
                landingPageURL: landingPageURL,
                workspaceName: workspaceName
            )
        }
    }

    private func bottomSpacing(for section: DashboardLayoutLogic.GridSection) -> CGFloat {
        switch section {
        case .kpiRow(let items):
            CGFloat(max(1, items.map(\.h).max() ?? 1)) * 10
        case .widget(let item):
            DashboardLayoutLogic.bottomSpacing(for: item)
        }
    }
}
