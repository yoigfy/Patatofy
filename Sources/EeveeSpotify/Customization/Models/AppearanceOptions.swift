import SwiftUI
import UIKit

enum AppFontStyle: String, CaseIterable, Codable, Identifiable {
    case system
    case rounded
    case serif
    case monospaced

    var id: String { rawValue }

    var localizedTitle: String {
        "font_style_\(rawValue)".localized
    }

    var swiftUIDesign: Font.Design {
        switch self {
        case .system: return .default
        case .rounded: return .rounded
        case .serif: return .serif
        case .monospaced: return .monospaced
        }
    }

    var uiFontDesign: UIFontDescriptor.SystemDesign? {
        switch self {
        case .system: return nil
        case .rounded: return .rounded
        case .serif: return .serif
        case .monospaced: return .monospaced
        }
    }
}

struct AppearanceOptions: Codable, Equatable {
    var accentColorHex: String = "#1ED760"
    var appFont: AppFontStyle = .system
    var boldAppText: Bool = false
    var lyricsFont: AppFontStyle = .system
    var lyricsFontScale: CGFloat = 1.0
    var lyricsBold: Bool = false
    var customLyricsTextColors: Bool = false
    var lyricsActiveLineColorHex: String = "#FFFFFF"
    var lyricsInactiveLineColorHex: String = "#B3B3B3"
}

extension AppearanceOptions {
    var accentColor: Color {
        Color(hex: accentColorHex)
    }

    var activeLyricsColor: Color {
        customLyricsTextColors ? Color(hex: lyricsActiveLineColorHex) : .white
    }

    var inactiveLyricsColor: Color {
        customLyricsTextColors
            ? Color(hex: lyricsInactiveLineColorHex)
            : Color.white.opacity(0.55)
    }
}
