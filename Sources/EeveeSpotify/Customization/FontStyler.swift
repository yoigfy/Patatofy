import ObjectiveC
import UIKit

struct FontStyler {
    private static var originalFontKey: UInt8 = 0
    private static var appliedFontKey: UInt8 = 0

    static func baseFont(for incomingFont: UIFont, on object: AnyObject) -> UIFont {
        if let appliedFont = objc_getAssociatedObject(object, &appliedFontKey) as? UIFont,
           appliedFont.isEqual(incomingFont),
           let originalFont = objc_getAssociatedObject(object, &originalFontKey) as? UIFont {
            return originalFont
        }

        return incomingFont
    }

    static func storedBaseFont(on object: AnyObject) -> UIFont? {
        objc_getAssociatedObject(object, &originalFontKey) as? UIFont
    }

    static func record(baseFont: UIFont, styledFont: UIFont, on object: AnyObject) {
        objc_setAssociatedObject(
            object,
            &originalFontKey,
            baseFont,
            .OBJC_ASSOCIATION_RETAIN_NONATOMIC
        )

        objc_setAssociatedObject(
            object,
            &appliedFontKey,
            styledFont,
            .OBJC_ASSOCIATION_RETAIN_NONATOMIC
        )
    }

    static func transform(font: UIFont, in view: UIView?) -> UIFont {
        let options = ThemeHelper.options

        let hasLyricsStyle = options.lyricsFont != .system
            || options.lyricsFontScale != 1
            || options.lyricsBold

        if hasLyricsStyle, let view = view, isInsideLyricsUI(view) {
            return styledFont(
                font,
                style: options.lyricsFont,
                scale: options.lyricsFontScale,
                bold: options.lyricsBold
            )
        }

        if options.appFont != .system || options.boldAppText {
            return styledFont(
                font,
                style: options.appFont,
                bold: options.boldAppText
            )
        }

        return font
    }

    private static func styledFont(
        _ font: UIFont,
        style: AppFontStyle,
        scale: CGFloat = 1,
        bold: Bool = false
    ) -> UIFont {
        guard
            style != .system || scale != 1 || bold,
            isCustomizableFont(font)
        else {
            return font
        }

        let size = max(1, font.pointSize * scale)

        if isSystemFont(font) || style == .system {
            var descriptor = font.fontDescriptor

            if let design = style.uiFontDesign,
               let designedDescriptor = descriptor.withDesign(design) {
                descriptor = designedDescriptor
            }

            if bold,
               let boldDescriptor = descriptor.withSymbolicTraits(
                   descriptor.symbolicTraits.union(.traitBold)
               ) {
                descriptor = boldDescriptor
            }

            return UIFont(descriptor: descriptor, size: size)
        }

        let baseFont = UIFont.systemFont(
            ofSize: size,
            weight: bold ? .bold : weight(for: font)
        )

        if let design = style.uiFontDesign,
           let designedDescriptor = baseFont.fontDescriptor.withDesign(design) {
            return UIFont(descriptor: designedDescriptor, size: size)
        }

        return baseFont
    }

    private static func isSystemFont(_ font: UIFont) -> Bool {
        let fontName = font.fontName.lowercased()
        let familyName = font.familyName.lowercased()

        return fontName.hasPrefix("sf")
            || fontName.hasPrefix(".sf")
            || familyName.hasPrefix("sf")
            || familyName.hasPrefix(".sf")
    }

    private static func isCustomizableFont(_ font: UIFont) -> Bool {
        if isSystemFont(font) {
            return true
        }

        let fontName = font.fontName.lowercased()
        let familyName = font.familyName.lowercased()

        let blockedNames = ["icon", "glyph", "symbol", "awesome"]

        if blockedNames.contains(where: {
            fontName.contains($0) || familyName.contains($0)
        }) {
            return false
        }

        let allowedNames = ["spotifymix", "circular", "helvetica", "avenir"]

        return allowedNames.contains(where: {
            fontName.contains($0) || familyName.contains($0)
        })
    }

    private static func weight(for font: UIFont) -> UIFont.Weight {
        let fontName = font.fontName.lowercased()

        if fontName.contains("black") {
            return .black
        }

        if fontName.contains("heavy") {
            return .heavy
        }

        if fontName.contains("extrabold") || fontName.contains("ultrabold") {
            return .heavy
        }

        if fontName.contains("semibold")
            || fontName.contains("demibold")
            || fontName.contains("demi") {
            return .semibold
        }

        if fontName.contains("bold") {
            return .bold
        }

        if fontName.contains("medium") {
            return .medium
        }

        if fontName.contains("light") {
            return .light
        }

        if fontName.contains("thin") {
            return .thin
        }

        if font.fontDescriptor.symbolicTraits.contains(.traitBold) {
            return .bold
        }

        return .regular
    }

    private static func isInsideLyricsUI(_ view: UIView) -> Bool {
        var responder: UIResponder? = view
        var depth = 0

        while let current = responder, depth < 32 {
            if String(describing: type(of: current)).lowercased().contains("lyric") {
                return true
            }

            responder = current.next
            depth += 1
        }

        return false
    }
}
