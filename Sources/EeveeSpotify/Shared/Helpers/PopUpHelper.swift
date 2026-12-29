import UIKit
import Orion

struct PopUpHelper {
    private static var isPopUpShowing = false
    
    static let sharedPresenter = type(
        of: Dynamic.SPTEncorePopUpPresenter
        .alloc(interface: SPTEncorePopUpPresenter.self)
    )
    .shared()

    static func showPopUp(
        message: String,
        buttonText: String,
        secondButtonText: String? = nil,
        onPrimaryClick: (() -> Void)? = nil,
        onSecondaryClick: (() -> Void)? = nil
    ) {
        DispatchQueue.main.async {
            if isPopUpShowing {
                return
            }

            let model = Dynamic.SPTEncorePopUpDialogModel
                .alloc(interface: SPTEncorePopUpDialogModel.self)
                .initWithTitle(
                    "Patatofy",
                    description: message,
                    image: nil,
                    primaryButtonTitle: buttonText,
                    secondaryButtonTitle: secondButtonText
                )

            let dialog = Dynamic.SPTEncorePopUpDialog
                .alloc(interface: SPTEncorePopUpDialog.self)
                .`init`()
            
            dialog.update(model)
            dialog.setEventHandler({ state in
                switch (state) {
                
                case .primary: onPrimaryClick?()
                case .secondary: onSecondaryClick?()

                }

                sharedPresenter.dismissPopupWithAnimate(true, clearQueue: false, completion: nil)
                isPopUpShowing.toggle()
            })

            isPopUpShowing.toggle()
            sharedPresenter.presentPopUp(dialog)
        }
    }
}
