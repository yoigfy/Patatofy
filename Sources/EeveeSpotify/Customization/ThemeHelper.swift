import SwiftUI
import UIKit

struct ThemeHelper {
    private static var cachedOptions = AppearanceOptions()
    private static var hasLoadedOptions = false

    static var options: AppearanceOptions {
        if !hasLoadedOptions {
            cachedOptions = UserDefaults.appearanceOptions
            hasLoadedOptions = true
        }

        return cachedOptions
    }

    static func reloadOptions() {
        cachedOptions = UserDefaults.appearanceOptions
        hasLoadedOptions = true
    }

    static var accentColor: Color {
        options.accentColor
    }

    static var accentUIColor: UIColor {
        UIColor(accentColor)
    }

    static var accentHexString: String {
        let hex = options.accentColorHex
            .trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
            .uppercased()

        return "#\(hex.isEmpty ? "1ED760" : hex)"
    }

    static func applyAccentColor() {
        let color = accentUIColor

        UIView.appearance().tintColor = color
        UISwitch.appearance().onTintColor = color
        UISlider.appearance().minimumTrackTintColor = color
    }

    static func refreshAccentColor() {
        reloadOptions()
        applyAccentColor()

        let color = accentUIColor

        if #available(iOS 15.0, *) {
            UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .flatMap { $0.windows }
                .forEach { $0.tintColor = color }
        }
        else {
            UIApplication.shared.windows.forEach { $0.tintColor = color }
        }
    }
}
