#if targetEnvironment(macCatalyst)
import SwiftUI
import WebKit
import PDFKit
import AVFoundation

struct MacArtifactGallery: View {
    let artifacts: [ArtifactItem]
    let scope: SATWorkspaceScope
    let open: (ArtifactItem) -> Void

    static func columns(for width: CGFloat) -> Int {
        width >= 896 ? 3 : width >= 576 ? 2 : 1
    }

    var body: some View {
        GeometryReader { geometry in
            let count = Self.columns(for: geometry.size.width - 32)
            ScrollView {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 16, alignment: .top), count: count), spacing: 16) {
                    ForEach(artifacts) { artifact in
                        Button { open(artifact) } label: {
                            MacArtifactCard(artifact: artifact, scope: scope)
                                .id(artifact)
                        }
                        .buttonStyle(.plain)
                        .accessibilityHint("Open artifact")
                    }
                }
                .padding(16)
            }
        }
    }
}

private struct MacArtifactCard: View {
    @Environment(\.satTheme) private var theme
    @Environment(AppSession.self) private var session
    let artifact: ArtifactItem
    let scope: SATWorkspaceScope
    @State private var preview: MacArtifactPreview?

    var body: some View {
        let p = theme.palette
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 5) {
                ForEach([Color.red, .yellow, .green], id: \.self) { color in
                    Circle().fill(color.opacity(0.85)).frame(width: 8, height: 8)
                }
                Text("PREVIEW").font(.satCaption2.weight(.semibold)).tracking(1).padding(.leading, 4)
                Spacer()
                Image(systemName: "arrow.up.right").font(.caption.bold())
            }
            .foregroundStyle(p.textMuted)
            .padding(.horizontal, 14).frame(height: 36)
            .accessibilityHidden(true)

            Rectangle().fill(p.primarySoft.opacity(0.4)).frame(height: 216)
                .overlay { previewContent }
                .clipped().allowsHitTesting(false).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 10) {
                Text(artifact.title.isEmpty ? artifact.id : artifact.title)
                    .font(.system(.title3, design: .serif, weight: .bold)).foregroundStyle(p.text)
                    .lineLimit(2)
                HStack {
                    badge(artifact.kindLabel.capitalized, color: p.primaryStrong)
                    badge(artifact.isPublic ? "Public" : "Private", color: artifact.isPublic ? p.primaryStrong : p.textMuted)
                }
                if let description = artifact.description, !description.isEmpty {
                    Text(description).font(.satSubheadline).lineLimit(2).foregroundStyle(p.textMuted)
                }
                HStack {
                    Text("@\(artifact.agentId ?? "main")")
                    Spacer()
                    if let age = SATRelativeTime.string(fromISO: artifact.updatedAt) { Text(age) }
                }
                .lineLimit(1).font(.satCaption).foregroundStyle(p.textMuted)
            }.padding(18)
        }
        .multilineTextAlignment(.leading)
        .background(p.surface)
        .clipShape(RoundedRectangle(cornerRadius: SATRadius.card, style: .continuous))
        .contentShape(Rectangle())
        .shadow(color: p.shadowSoft, radius: 7, y: 4)
        .task(id: session.isShowingCachedWorkspace) { await loadPreview() }
        .onDisappear { preview = nil }
    }

    private func badge(_ title: String, color: Color) -> some View {
        Text(title).font(.satCaption2.weight(.semibold)).lineLimit(1)
            .foregroundStyle(color).padding(.horizontal, 10).padding(.vertical, 4)
            .background(Capsule().fill(color.opacity(0.1)))
    }

    @ViewBuilder private var previewContent: some View {
        switch preview {
        case .image(let image):
            Image(uiImage: image).resizable().scaledToFill()
        case .text(let text):
            Text(verbatim: text).font(.system(.caption, design: .monospaced)).foregroundStyle(theme.palette.text)
                .lineSpacing(3).padding(16).lineLimit(11)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        case .site(let html):
            ProgressView().background {
                MacArtifactSite(html: html) { snapshot in
                    guard scope == SATWorkspaceScope(session: session), case .site(let current) = preview,
                          current == html else { return }
                    preview = snapshot.map(MacArtifactPreview.image) ?? .unavailable
                }
                .frame(width: 1, height: 1)
                .task {
                    // A stalled or terminated renderer must not leave the card spinning.
                    try? await Task.sleep(for: .seconds(12))
                    guard !Task.isCancelled, case .site(let current) = preview, current == html else { return }
                    preview = .unavailable
                }
            }
        case .unavailable:
            VStack(spacing: 12) {
                Image(systemName: "doc.richtext").font(.largeTitle)
                Text("Open \(artifact.kindLabel)").font(.satSubheadline.weight(.medium))
            }.foregroundStyle(theme.palette.primaryStrong)
        case nil:
            ProgressView()
        }
    }

    private func loadPreview() async {
        preview = nil
        if scope.preview {
            preview = artifact.kind == "site" ? .site(SATBuildPaths.starter(title: artifact.title)) : .text(artifact.description ?? artifact.title)
            return
        }
        guard scope == SATWorkspaceScope(session: session), !session.isShowingCachedWorkspace,
              let source = MacArtifactSource(artifact), let api = session.makeTenantAPI() else {
            preview = .unavailable
            return
        }
        do {
            // Avoid fetching transient cards during a quick scroll.
            try await Task.sleep(for: .milliseconds(120))
            let value = try await source.read(using: api.studio)
            guard !Task.isCancelled, scope == SATWorkspaceScope(session: session), !session.isShowingCachedWorkspace else { return }
            preview = value
        } catch {
            if !Task.isCancelled { preview = .unavailable }
        }
    }
}

private enum MacArtifactPreview {
    case image(UIImage), text(String), site(String), unavailable
}

/// Only request an authorized agent file, never a public share or a URL supplied by a document.
struct MacArtifactSource {
    enum Kind { case image, video, pdf, text, site }
    let kind: Kind
    let request: String

    init?(_ artifact: ArtifactItem) {
        let agent = (artifact.agentId ?? "main").trimmingCharacters(in: .whitespacesAndNewlines)
        guard (1...100).contains(agent.utf8.count), agent.utf8.allSatisfy({
            (65...90).contains($0) || (97...122).contains($0) || (48...57).contains($0) || $0 == 45 || $0 == 95
        }) else { return nil }
        let route = "/api/fs/\(agent)"
        var path = (artifact.path ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        if path.isEmpty, let url = URLComponents(string: artifact.url ?? ""), url.scheme == nil, url.host == nil {
            if url.path == route {
                path = url.queryItems?.first { $0.name == "p" }?.value ?? ""
            } else if url.path.hasPrefix(route + "/preview/") {
                path = String(url.path.dropFirst((route + "/preview/").count))
            }
        }
        guard !path.contains("://"), !path.hasPrefix("//"), path.rangeOfCharacter(from: .controlCharacters) == nil else { return nil }
        if path.hasPrefix("./") { path.removeFirst(2) }
        path = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard SATBuildPaths.validRelative(path), path.utf8.count <= 2048 else { return nil }
        let ext = (path as NSString).pathExtension.lowercased()
        let mime = artifact.mimeType?.lowercased() ?? ""
        switch ext {
        case "jpg", "jpeg", "png", "gif", "webp", "heic", "avif": kind = .image
        case "mp4", "mov", "m4v": kind = .video
        case "pdf": kind = .pdf
        case "html", "htm": kind = .site
        case "txt", "md", "mdx", "csv", "tsv", "json", "yaml", "log", "xml", "css", "js", "ts", "py": kind = .text
        case "" where ["site", "html", "dashboard", "widget", "landing_page"].contains(artifact.kind?.lowercased() ?? "") || mime == "text/html":
            path += "/index.html"
            kind = .site
        default:
            guard mime.hasPrefix("text/") else { return nil }
            kind = .text
        }
        let operation = kind == .image ? "thumb&w=640" : "raw"
        request = "\(route)?op=\(operation)&p=\(SATBuildPaths.query(path))"
    }

    fileprivate func read(using api: SATStudioAPI) async throws -> MacArtifactPreview {
        let maxBytes = kind == .video ? 25_000_000 : kind == .pdf ? 8_000_000 : 2_000_000
        let file = try await api.client.downloadStudioAsset(request, maximumBytes: maxBytes)
        defer { try? FileManager.default.removeItem(at: file) }
        try Task.checkCancellation()
        switch kind {
        case .image:
            let decoded = try await SATImaginePreviewDecoder.make(file, kind: .image)
            return .image(decoded.image)
        case .video:
            // Local containers only. Never resolve a playlist or a linked clip in a background preview.
            let handle = try FileHandle(forReadingFrom: file)
            defer { try? handle.close() }
            guard try handle.read(upToCount: 8)?.suffix(4) == Data("ftyp".utf8) else { return .unavailable }
            let asset = AVURLAsset(url: file, options: [
                AVURLAssetReferenceRestrictionsKey: AVAssetReferenceRestrictions.forbidAll.rawValue
            ])
            let frames = AVAssetImageGenerator(asset: asset)
            frames.maximumSize = CGSize(width: 640, height: 640)
            frames.appliesPreferredTrackTransform = true
            let frame = try await frames.image(at: .zero)
            return .image(UIImage(cgImage: frame.image))
        case .pdf:
            let thumbnail = await Task.detached(priority: .utility) { () -> UIImage? in
                guard let document = PDFDocument(url: file), let page = document.page(at: 0) else { return nil }
                return page.thumbnail(of: CGSize(width: 640, height: 800), for: .cropBox)
            }.value
            guard let thumbnail else { return .unavailable }
            return .image(thumbnail)
        case .site, .text:
            let data = try Data(contentsOf: file)
            if kind == .site, let html = String(data: data, encoding: .utf8) { return .site(html) }
            guard !data.isEmpty, !data.prefix(4096).contains(0) else { return .unavailable }
            return .text(String(decoding: data.prefix(4096), as: UTF8.self))
        }
    }
}

/// Inert, ephemeral thumbnail. Only the explicit open action uses the full viewer.
private struct MacArtifactSite: UIViewRepresentable {
    let html: String
    let complete: (UIImage?) -> Void

    final class Coordinator: NSObject, WKNavigationDelegate {
        var complete: ((UIImage?) -> Void)?

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            // A scaled WebKit backing layer may be blank in a Catalyst grid.
            // Freeze the first paint as an image and release the browser for this card.
            let config = WKPDFConfiguration()
            config.rect = webView.bounds
            webView.createPDF(configuration: config) { [weak self] result in
                guard let self, let complete else { return }
                self.complete = nil
                guard let data = try? result.get(),
                      let page = PDFDocument(data: data)?.page(at: 0) else {
                    complete(nil)
                    return
                }
                complete(page.thumbnail(of: CGSize(width: 640, height: 480), for: .cropBox))
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            complete?(nil)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            complete?(nil)
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(navigationAction.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    // SwiftUI may initially propose a zero-sized overlay. Give WebKit its own
    // fixed layout viewport so HTML is rendered before capturing the card.
    final class Viewport: UIView {
        let browser: WKWebView

        init(_ browser: WKWebView) {
            self.browser = browser
            super.init(frame: .zero)
            clipsToBounds = true
            isUserInteractionEnabled = false
            accessibilityElementsHidden = true
            addSubview(browser)
        }

        required init?(coder: NSCoder) { nil }
    }

    func makeUIView(context: Context) -> Viewport {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.defaultWebpagePreferences.allowsContentJavaScript = false
        let view = WKWebView(frame: CGRect(x: 0, y: 0, width: 640, height: 440), configuration: config)
        let viewport = Viewport(view)
        context.coordinator.complete = complete
        view.navigationDelegate = context.coordinator
        let policy = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"
        view.loadHTMLString("<meta http-equiv=\"Content-Security-Policy\" content=\"\(policy)\">" + html, baseURL: nil)
        return viewport
    }

    func updateUIView(_ view: Viewport, context: Context) {}
    static func dismantleUIView(_ view: Viewport, coordinator: Coordinator) {
        coordinator.complete = nil
        view.browser.navigationDelegate = nil
        view.browser.stopLoading()
    }
}
#endif
