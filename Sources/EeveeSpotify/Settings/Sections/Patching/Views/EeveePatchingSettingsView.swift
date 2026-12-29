import SwiftUI
import UIKit

struct EeveePatchingSettingsView: View {
    @State var overwriteConfiguration = UserDefaults.overwriteConfiguration

    var body: some View {
        List {
            Section(
                footer: Text(
                    "patching_description"
                        .localizeWithFormat("restart_is_required_description".localized)
                    + "\n\n"
                    + "overwrite_configuration_description".localized
                )
            ) {
                Toggle(
                    "overwrite_configuration".localized,
                    isOn: $overwriteConfiguration
                )
            }
            
            .onChange(of: overwriteConfiguration) { overwriteConfiguration in
                UserDefaults.overwriteConfiguration = overwriteConfiguration
                OfflineHelper.resetData()
            }
            
            NonIPadSpacerView()
        }
        .listStyle(GroupedListStyle())
    }
}
