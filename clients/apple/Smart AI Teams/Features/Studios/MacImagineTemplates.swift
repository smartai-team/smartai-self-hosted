#if targetEnvironment(macCatalyst)
import SwiftUI
import ImageIO

enum MacImagineMode: String, CaseIterable, Identifiable {
    case image, video, faceless
    var id: String { rawValue }
}

struct MacImagineTemplate: Decodable, Identifiable {
    let id: String
    let mode: String
    let title: String
    let prompt: String
    let aspect: String
    // Load only a tile-sized thumbnail while the cell is on screen.
    nonisolated static func thumbnail(_ id: String) -> CGImage? {
        guard let url = Bundle.main.url(forResource: "inspiration-" + id, withExtension: "jpg"),
              let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        return CGImageSourceCreateThumbnailAtIndex(source, 0, [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 560
        ] as CFDictionary)
    }

    static let catalog: [Self] = {
        guard let url = Bundle.main.url(forResource: "ImagineTemplates", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let rows = try? JSONDecoder().decode([Self].self, from: data) else { return [] }
        return rows
    }()

    static func matching(_ mode: MacImagineMode, query: String) -> [Self] {
        let terms = query.lowercased().split(whereSeparator: \.isWhitespace)
        return catalog.filter { row in
            guard row.mode == mode.rawValue else { return false }
            let text = (row.title + " " + row.id.replacingOccurrences(of: "-", with: " ") + " " + row.prompt).lowercased()
            return terms.allSatisfy { text.contains($0) }
        }
    }
}

struct MacImagineTemplates: View {
    @Environment(\.satTheme) private var theme
    let mode: MacImagineMode
    let select: (MacImagineTemplate) -> Void
    @State private var query = ""

    var body: some View {
        let rows = MacImagineTemplate.matching(mode, query: query)
        HStack {
            Text(mode.rawValue.capitalized + " inspiration").font(.title3.weight(.semibold))
            Spacer()
            HStack {
                Image(systemName: "magnifyingglass")
                TextField("Search templates", text: $query).textFieldStyle(.plain)
                if !query.isEmpty {
                    Button("Clear search", systemImage: "xmark.circle.fill") { query = "" }.labelStyle(.iconOnly)
                }
            }
            .font(.body).padding(10).frame(maxWidth: 240)
            .background(theme.palette.surfaceMuted, in: Capsule())
        }
        if rows.isEmpty {
            Text(MacImagineTemplate.catalog.isEmpty ? "Templates unavailable" : "No matching templates")
                .foregroundStyle(theme.palette.textMuted).padding()
        }
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 172, maximum: 310), spacing: 14)], spacing: 18) {
            ForEach(rows) { row in
                Button {
                    select(row)
                } label: {
                    VStack(alignment: .leading, spacing: 7) {
                        Color.clear.aspectRatio(1.28, contentMode: .fit)
                            .overlay {
                                MacImagineCover(id: row.id)
                            }
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        Text(row.title).font(.satSubheadline.weight(.semibold)).lineLimit(1)
                    }.contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .help(row.prompt)
                .accessibilityLabel(row.title)
            }
        }
    }
}

private struct MacImagineCover: View {
    let id: String
    @State private var image: CGImage?

    var body: some View {
        Group {
            if let image {
                Image(decorative: image, scale: 1).resizable().scaledToFill()
            } else {
                Color.secondary.opacity(0.1)
            }
        }
        .task(id: id) {
            let thumbnail = await Task.detached(priority: .utility) { [id] in
                MacImagineTemplate.thumbnail(id)
            }.value
            if !Task.isCancelled { image = thumbnail }
        }
        .onDisappear { image = nil }
    }
}

/// Template briefs remain editable without a model and never start paid work.
struct MacImagineBrief: View {
    @Environment(\.dismiss) private var dismiss
    let template: MacImagineTemplate
    let scope: SATWorkspaceScope
    @State private var prompt = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Button("Close", systemImage: "xmark") { dismiss() }.labelStyle(.iconOnly)
                Text(template.title).font(.headline)
            }
            TextEditor(text: $prompt).font(.body).frame(minHeight: 140)
            if template.mode == "faceless" {
                Text("Copy your brief into Faceless Studio on the web to review narration and costs.")
                    .font(.callout)
            }
            HStack {
                Button("Copy brief") { UIPasteboard.general.string = prompt }
                if let url = scope.baseURL, url.scheme == "https", !scope.preview {
                    Link("Open Imagine", destination: url.appendingPathComponent("imagine"))
                }
            }
        }
        .padding(24)
        .onAppear { prompt = template.prompt }
    }
}
#endif
