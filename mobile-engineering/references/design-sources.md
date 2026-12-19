# Design practices for mobile projects

## Give each screen a job

Before styling, identify what the person needs to recognize, decide, or finish on this screen. Use the product's real content to plan the hierarchy. Compare the screen with the one before and after it so labels, navigation, and visual emphasis stay consistent along the journey.

- On discovery and detail screens, show the place, item, or outcome where imagery helps people choose. Place the facts that affect the decision near that image and keep the primary action easy to find.
- During checkout, navigation, or another active task, give the next action or instruction the strongest emphasis. Use typography, shape, or color to reinforce priority with a readable label.
- Carry branding through image treatment, semantic color, and text roles. Use the project's native or cross-platform components for system navigation, safe areas, editable controls, and gestures. Check that custom styling preserves those behaviors.
- Use motion to explain where content came from or confirm what changed. Keep the resulting state easy to recognize with reduced motion enabled. Record the source and required credits for any licensed visual.

## Apply the same principles to mobile web

On a public PWA or TWA route, organize content around the visitor's decision. A venue page should surface visit details and booking early. A product page should show the product at a useful scale and connect the next action to its real price or availability. A software page should show the workflow the visitor is deciding whether to try.

Prioritize the first viewport and avoid moving the primary action when media loads. If navigation or an action stays fixed, check the last list item, the keyboard, and system insets. For installable sites also follow the [PWA guide](pwa.md) and, where applicable, the [TWA guide](twa.md).

## Compare tasks across platforms

Compare the user's goal, essential content, action, completion rule and return point. When cards look alike, share stable presentation only where changes should propagate together. Keep recommendation and commitment policies separate. Change a rule in just one flow using test data, then exercise both. Verify the other flow's action and completion rule stay intact, including during delayed confirmation.

Run the same task with a smaller window, enlarged text and an interruption. On [Android](android.md#from-navigation-to-state) try system Back after resizing. On [iPad](apple.md#navigation-and-ownership) collapse the split view with an item selected. For an installed web app check launcher reentry. Keep platform navigation conventions. For a submission, test both resume and a separate process restart. At each return, compare the [recognized object and outcome](verification.md#intent-and-orientation) with the service record. Count effects before and after recovery to detect a duplicate hidden by the UI.

## Verify on the intended surface

Exercise the primary journey on a compact viewport and at a larger text setting. Check safe areas, dark mode where supported, reduced motion, and media fallback. Inspect native screens on a device or simulator and web routes in a browser. For a packaged TWA, also verify entry and system Back on Android. Record the result using the [mobile verification guide](verification.md).

## Credits

- Adapted subject-led design and visual review principles from [Anthropic frontend-design 1.1.1](https://github.com/anthropics/claude-plugins-official/tree/73c8cf3ea7e296057b467990f2f5d61b4c922260/plugins/frontend-design).
- Adapted imagery, section hierarchy, and device review practices from [Taste Skill 2.5.1 by Leonxlnx](https://github.com/Leonxlnx/taste-skill/tree/6c0b5c78f5d31776e2210305abaa210cdc0030bf).
