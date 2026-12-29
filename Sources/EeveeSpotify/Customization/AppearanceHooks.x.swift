import Orion
import UIKit

struct AppCustomizationGroup: HookGroup { }

class UILabelFontHook: ClassHook<UILabel> {
    typealias Group = AppCustomizationGroup
    static let targetName = "UILabel"

    func setFont(_ font: UIFont) {
        let baseFont = FontStyler.baseFont(for: font, on: target)
        let styledFont = FontStyler.transform(font: baseFont, in: target)

        FontStyler.record(
            baseFont: baseFont,
            styledFont: styledFont,
            on: target
        )

        orig.setFont(styledFont)
    }

    func didMoveToWindow() {
        orig.didMoveToWindow()

        guard
            target.window != nil,
            let baseFont = FontStyler.storedBaseFont(on: target)
        else {
            return
        }

        let styledFont = FontStyler.transform(font: baseFont, in: target)

        if let currentFont = target.font, currentFont.isEqual(styledFont) {
            FontStyler.record(
                baseFont: baseFont,
                styledFont: styledFont,
                on: target
            )
            return
        }

        target.font = baseFont
    }
}

class UITextFieldFontHook: ClassHook<UITextField> {
    typealias Group = AppCustomizationGroup
    static let targetName = "UITextField"

    func setFont(_ font: UIFont) {
        let baseFont = FontStyler.baseFont(for: font, on: target)
        let styledFont = FontStyler.transform(font: baseFont, in: target)

        FontStyler.record(
            baseFont: baseFont,
            styledFont: styledFont,
            on: target
        )

        orig.setFont(styledFont)
    }
}

class UITextViewFontHook: ClassHook<UITextView> {
    typealias Group = AppCustomizationGroup
    static let targetName = "UITextView"

    func setFont(_ font: UIFont) {
        let baseFont = FontStyler.baseFont(for: font, on: target)
        let styledFont = FontStyler.transform(font: baseFont, in: target)

        FontStyler.record(
            baseFont: baseFont,
            styledFont: styledFont,
            on: target
        )

        orig.setFont(styledFont)
    }
}
