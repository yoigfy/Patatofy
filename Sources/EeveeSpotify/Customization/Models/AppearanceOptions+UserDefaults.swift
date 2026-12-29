import Foundation

extension UserDefaults {
    @UserDefault(
        key: "appearanceOptions",
        defaultValue: AppearanceOptions()
    )
    static var appearanceOptions
}
