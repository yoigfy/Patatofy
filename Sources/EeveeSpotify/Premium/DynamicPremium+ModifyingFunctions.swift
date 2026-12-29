import Foundation
import UIKit

func modifyRemoteConfiguration(_ configuration: inout UcsResponse) {
    modifyAttributes(&configuration.attributes.accountAttributes)
    
    if UserDefaults.overwriteConfiguration {
        configuration.resolve.configuration = try! BundleHelper.shared.resolveConfiguration()
    }
    
    modifyAssignedValues(&configuration.assignedValues)
}

private let propertyReplacements = [
    // Premium features unlocked for free
    EeveePropertyReplacement(name: "crossfade_enabled", scope: "ios-feature-settings", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "automix_enabled", scope: "ios-feature-settings", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "crossfade_enabled", scope: "core-playback-setup", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "use_playback_settings_crossfade", scope: "ios-feature-settings", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "use_playback_settings_gapless", scope: "ios-feature-settings", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "enable_queue_expiration", scope: "core-player", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "enable_lyrics_share", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "lyrics_share_enabled", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "is_lyrics_share_enabled", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "lyrics_shareable", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_share_link_preview_uploads", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_sharing_v2", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_lyrics_share", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "lyrics_share_enabled", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "is_lyrics_share_enabled", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "lyrics_shareable", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_share_link_preview_uploads", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_sharing_v2", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_lyrics_sharing", scope: "ios-feature-lyrics", modification: .forceBool(true)),
    EeveePropertyReplacement(name: "enable_lyrics_sharing", modification: .forceBool(true)),

    // Playback limits, capping, and queue restrictions
    EeveePropertyReplacement(name: "enable_common_capping", modification: .remove),
    EeveePropertyReplacement(name: "enable_pns_common_capping", modification: .remove),
    EeveePropertyReplacement(name: "enable_pick_and_shuffle_common_capping", modification: .remove),
    EeveePropertyReplacement(scope: "ios-feature-queue", modification: .remove),
    EeveePropertyReplacement(name: "enable_free_on_demand_experiment", modification: .remove),
    EeveePropertyReplacement(name: "enable_free_on_demand_context_menu_experiment", modification: .remove),
    EeveePropertyReplacement(name: "enable_mft_plus_queue", modification: .remove),
    EeveePropertyReplacement(name: "enable_mft_plus_extended_queue", modification: .remove),
    EeveePropertyReplacement(name: "enable_playback_timeout_service", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_playback_timeout_error_ui", modification: .setBool(false)),
    EeveePropertyReplacement(name: "playback_timeout_action", modification: .setEnum("Nothing")),
    EeveePropertyReplacement(name: "is_remove_from_queue_enabled_for_mft_plus", modification: .remove),
    EeveePropertyReplacement(name: "is_reordering_for_mft_plus_allowed", modification: .remove),
    EeveePropertyReplacement(name: "should_nova_scroll_use_scrollsita", modification: .remove),
    EeveePropertyReplacement(name: "enable_pick_and_shuffle_dynamic_cap", modification: .remove),
    EeveePropertyReplacement(name: "pick_and_shuffle_timecap", modification: .remove),
    EeveePropertyReplacement(name: "music_video_upsell_enabled", scope: "ios-reinventfree-timecappivot-impl", modification: .forceBool(false)),

    // Ads, campaigns, promos, and upsells
    EeveePropertyReplacement(name: "ad_metadata", modification: .remove),
    EeveePropertyReplacement(name: "ad_slots", modification: .remove),
    EeveePropertyReplacement(name: "enable_campaigns", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_promotions", modification: .setBool(false)),
    EeveePropertyReplacement(name: "is_enabled_pt2", scope: "ios-feature-shuffletoggleupsell", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "linear_upsell_new_style_experiment_enabled", scope: "ios-feature-shuffletoggleupsell", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "play_modes_upsell_new_style_experiment_enabled", scope: "ios-feature-shuffletoggleupsell", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "free_user_shuffle_upsell_sheet_enabled", scope: "ios-jam-freeusershuffleupsellsheetpage-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "free_user_skip_upsell_sheet_enabled", scope: "ios-jam-freeuserskipupsellpage-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "free_hosted_jams_upsell_enabled", scope: "ios-jam-freehostedjamsupsell-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "is_promo_cta_enabled", scope: "ios-reinventfree-contextualupsellpremiumpromo-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "show_time_cap_upsell_with_premium_badge", scope: "ios-reinventfree-contextualupsellpremiumpromo-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "enable_video_time_cap_upsell", scope: "ios-reinventfree-controllerui-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "enable_video_time_cap_upsell_on_search", scope: "ios-reinventfree-controllerui-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "is_gbb_upsell_enabled", scope: "ios-settings-mediaqualitypageplugin-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "should_show_pigeon_upsell", scope: "ios-settings-mediaqualitypageplugin-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "preview_ended_upsell_enabled", scope: "ios-system-listeningparties", modification: .forceBool(false)),
    EeveePropertyReplacement(scope: "ios-ad-on-app-open", modification: .remove),
    EeveePropertyReplacement(scope: "ios-feature-adonappopen", modification: .remove),
    EeveePropertyReplacement(scope: "marquee", modification: .remove),
    EeveePropertyReplacement(scope: "ios-feature-marquee", modification: .remove),
    EeveePropertyReplacement(scope: "leavebehindadsbase", modification: .remove),
    EeveePropertyReplacement(scope: "ios-feature-leavebehindadsbase", modification: .remove),
    EeveePropertyReplacement(name: "unified_leavebehind_npv_scroll_music_enabled", scope: "ios-nowplaying-scroll-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "unified_leavebehind_npv_scroll_podcast_enabled", scope: "ios-nowplaying-scroll-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "use_unified_leavebehind_fetch", scope: "ios-feature-embeddedplaylist", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "foreground_enabled", scope: "ios-adsnowplaying-embeddednpv-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "music_track_change_enabled", scope: "ios-adsnowplaying-embeddednpv-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(name: "enable_ads_on_podcast", scope: "ios-adsnowplaying-embeddednpv-impl", modification: .forceBool(false)),
    EeveePropertyReplacement(scope: "ios-feature-instreamads", modification: .remove),
    EeveePropertyReplacement(scope: "ios-adsembedded-embeddedctaelements-impl", modification: .remove),
    EeveePropertyReplacement(scope: "ios-adsnowplaying-embeddednpv-impl", modification: .remove),
    EeveePropertyReplacement(scope: "ios-adsplatform-elementimpl", modification: .remove),
    EeveePropertyReplacement(scope: "ios-system-adssponsoredcontext", modification: .remove),
    EeveePropertyReplacement(scope: "ios-feature-adsswift", modification: .remove),
    EeveePropertyReplacement(name: "embedded_npv_video_show_with_canvas", scope: "ios-feature-adsnowplayingui", modification: .forceBool(false)),
    EeveePropertyReplacement(scope: "ios-feature-adsidentitytracking", modification: .remove),
    EeveePropertyReplacement(name: "prompted_playlist_merchandizing_enabled", scope: "ios-feature-search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "social_proof_playlist_enabled", scope: "ios-feature-search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "social_proof_plays_in_search_enabled", scope: "ios-feature-search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "video_carousel_section_enabled", scope: "ios-feature-search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "watch_feed_section_enabled", scope: "ios-feature-search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_display_element", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_video_element", modification: .setBool(false)),
    EeveePropertyReplacement(name: "is_promo_cta_enabled", modification: .setBool(false)),
    EeveePropertyReplacement(name: "disable_suggested_tracks_upsell", modification: .setBool(true)),
    EeveePropertyReplacement(name: "is_enabled_pt2", modification: .setBool(false)),
    EeveePropertyReplacement(name: "show_skip_button_during_skippable_ads", modification: .setBool(true)),
    EeveePropertyReplacement(name: "sponsored_playlist_v2_header_dismissible", modification: .setBool(true)),
    EeveePropertyReplacement(name: "use_mock_sponsorship_endpoint", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_interstitials", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_interstitial", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_overlays", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_overlay", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_promotions_on_home", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_promotions_on_search", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_billboard", modification: .setBool(false)),
    EeveePropertyReplacement(name: "enable_billboards", modification: .setBool(false))
]

private func modifyAssignedValues(_ values: inout [AssignedValue]) {
    applyPropertyReplacements(propertyReplacements, to: &values)
    
    for index in values.indices {
        let scope = values[index].propertyID.scope.lowercased()
        let name = values[index].propertyID.name.lowercased()
        
        guard
            case .boolValue(let boolValue) = values[index].structuredValue,
            boolValue.value
        else {
            continue
        }
        
        if isCohortAdOrUpsellFlag(scope: scope, name: name) {
            values[index].boolValue = BoolValue.with { $0.value = false }
        }
    }
}

private func applyPropertyReplacements(
    _ replacements: [EeveePropertyReplacement],
    to values: inout [AssignedValue]
) {
    for replacement in replacements {
        let matchingIndices = values.indices.filter { index in
            let value = values[index]
            let nameMatches = replacement.name.map { value.propertyID.name == $0 } ?? true
            let scopeMatches = replacement.scope.map { value.propertyID.scope == $0 } ?? true
            return nameMatches && scopeMatches
        }
        
        if matchingIndices.isEmpty,
           case .forceBool(let newValue) = replacement.modification,
           let name = replacement.name,
           let scope = replacement.scope {
            values.append(AssignedValue.with {
                $0.propertyID = AssignedIdentifier.with {
                    $0.scope = scope
                    $0.name = name
                }
                $0.boolValue = BoolValue.with { $0.value = newValue }
            })
            continue
        }
        
        for index in matchingIndices.sorted(by: >) {
            switch replacement.modification {
            case .remove:
                values.remove(at: index)
                
            case .setBool(let newValue), .forceBool(let newValue):
                values[index].boolValue = BoolValue.with { $0.value = newValue }
                
            case .setEnum(let newValue):
                values[index].enumValue = EnumValue.with { $0.value = newValue }
            }
        }
    }
}

private func isCohortAdOrUpsellFlag(scope: String, name: String) -> Bool {
    if name.hasPrefix("disable_")
        || name.contains("dismissible")
        || name.contains("skip_button")
        || name.contains("detection")
        || name.contains("verif")
        || scope.contains("detection") {
        return false
    }
    
    let tokens = "\(scope).\(name)".split { !$0.isLetter && !$0.isNumber }.map(String.init)
    let adTokens: Set<String> = [
        "ad", "ads", "adsbase", "adsswift", "adonappopen", "instreamads",
        "leavebehind", "leavebehinds", "leavebehindadsbase", "marquee",
        "upsell", "upsells", "sponsored", "adssponsoredcontext", "realtimead"
    ]
    
    return tokens.contains { adTokens.contains($0) }
}

private func modifyAttributes(_ attributes: inout [String: AccountAttribute]) {
    let oneYearFromNow = Calendar.current.date(byAdding: .year, value: 1, to: Date())!
    
    let formatter = ISO8601DateFormatter()
    formatter.timeZone = TimeZone(abbreviation: "UTC")
    
    attributes["ab-ad-player-targeting"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["ad-formats"] = AccountAttribute.with {
        $0.stringValue = ""
    }
    
    attributes["ads"] = AccountAttribute.with {
        $0.boolValue = false
    }
    
    attributes["allow-advertising-id-transmission"] = AccountAttribute.with {
        $0.boolValue = false
    }
    
    attributes["audio-ad-frequency"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["can_use_superbird"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["catalogue"] = AccountAttribute.with {
        $0.stringValue = "premium"
    }
    
    attributes["enable-crossfade-product-state"] = AccountAttribute.with {
        $0.stringValue = "1"
    }
    
    attributes["enable-gapless-product-state"] = AccountAttribute.with {
        $0.stringValue = "1"
    }
    
    attributes["financial-product"] = AccountAttribute.with {
        $0.stringValue = "pr:premium,tc:0"
    }
    
    attributes["force_logout"] = AccountAttribute.with {
        $0.stringValue = ""
    }
    
    attributes["forced_logout"] = AccountAttribute.with {
        $0.stringValue = ""
    }
    
    attributes["forced_logout_abroad_since"] = AccountAttribute.with {
        $0.stringValue = ""
    }
    
    attributes["high-bitrate"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["is-eligible-premium-unboxing"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["libspotify"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["logout_required"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["mixing-tools"] = AccountAttribute.with {
        $0.stringValue = "EDIT"
    }
    
    attributes["mobile"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["name"] = AccountAttribute.with {
        $0.stringValue = "Spotify Premium"
    }
    
    attributes["nft-disabled"] = AccountAttribute.with {
        $0.stringValue = "1"
    }
    
    attributes["offline"] = AccountAttribute.with {
        $0.boolValue = true // allow downloading
    }
    
    attributes["on-demand"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["payments-initial-campaign"] = AccountAttribute.with {
        $0.stringValue = "default"
    }
    
    attributes["pick-and-shuffle"] = AccountAttribute.with {
        $0.boolValue = false
    }
    
    attributes["player-license"] = AccountAttribute.with {
        $0.stringValue = "premium"
    }
    
    attributes["player-license-v2"] = AccountAttribute.with {
        $0.stringValue = "premium"
    }
    
    attributes["product"] = AccountAttribute.with {
        $0.stringValue = "premium"
    }
    
    attributes["product-expiry"] = AccountAttribute.with {
        $0.stringValue = formatter.string(from: oneYearFromNow)
    }
    
    attributes["restrict-advertising-id-transmission"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["session_invalidated"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["shuffle"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["shuffle-eligible"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["shuffle-mode"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["social-session"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["social-session-free-tier"] = AccountAttribute.with {
        $0.boolValue = false
    }
    
    attributes["streaming"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["streaming-rules"] = AccountAttribute.with {
        $0.stringValue = ""
    }
    
    attributes["subscription-enddate"] = AccountAttribute.with {
        $0.stringValue = formatter.string(from: oneYearFromNow)
    }
    
    attributes["tablet-free"] = AccountAttribute.with {
        $0.boolValue = false
    }
    
    attributes["type"] = AccountAttribute.with {
        $0.stringValue = "premium"
    }
    
    attributes["unrestricted"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    attributes["video-ad-frequency"] = AccountAttribute.with {
        $0.stringValue = "0"
    }
    
    attributes["your-library-tags"] = AccountAttribute.with {
        $0.boolValue = true
    }
    
    // Remove attributes that trigger trials, upsells, ads, or forced logouts.
    attributes.removeValue(forKey: "ad-formats-preroll-video")
    attributes.removeValue(forKey: "ad-session-persistence")
    attributes.removeValue(forKey: "at-signal")
    attributes.removeValue(forKey: "feature-set-id-masked")
    attributes.removeValue(forKey: "is-eligible-for-trial")
    attributes.removeValue(forKey: "is-eligible-for-upsell")
    attributes.removeValue(forKey: "is-premium-eligible")
    attributes.removeValue(forKey: "last-premium-activation-date")
    attributes.removeValue(forKey: "on-demand-trial")
    attributes.removeValue(forKey: "on-demand-trial-in-progress")
    attributes.removeValue(forKey: "payment-state")
    attributes.removeValue(forKey: "smart-shuffle")
    attributes.removeValue(forKey: "strider-key")
    attributes.removeValue(forKey: "upsell-state")
    
    for i in 1...100 {
        attributes.removeValue(forKey: "is-premium-eligible-v\(i)")
    }
}
