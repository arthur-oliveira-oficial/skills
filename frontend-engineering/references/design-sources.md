# Design practices for web projects

## Plan around the visitor's task

Write a short brief with the actual audience, the visitor's primary action, and the proof they need before acting. Sketch the sections in the order those questions arise. Assign each section a distinct purpose and use its heading, imagery, or demonstration to earn its space.

| Site | Lead with | Put within easy reach |
| --- | --- | --- |
| Local venue | A photograph that shows what a visit feels like | Location, opening hours, and the action for visiting, ordering, or booking |
| Physical product | A clear view of the product at a readable scale | Details shown in use, real variants, and the relevant purchase information |
| Professional service | Work, people, or results that explain the service | Scope, relevant evidence, and the next step for contacting or booking |
| Software | A recognizable workflow with realistic sample content | What goes in, what comes out, and how to try it |

## Give the page a visual direction

- Build the palette, type roles, spacing, and layout around the product's subject and brand. For an existing project, carry those decisions through its tokens and components. For new projects, follow the [stack rule](../SKILL.md#workflow).
- Give the opening one visual priority. Let a product detail, a specific headline, or a demonstrable action carry it. Use a different composition or supporting asset when a later section answers a different question.
- Use photography and screenshots that explain what the visitor will see or use. Use licensed stand-ins where appropriate, record their sources and required credits, and flag replacements for client review.
- Use one main action per section. Add secondary actions, labels, or dividers when they clarify a choice or relationship. Use motion to reveal a change or emphasize a key moment, and provide the same information with reduced motion.

See [visual direction](visual-direction.md) for the broader design process and [screen states](screen-states.md) for empty, loading, and error states.

## Review the rendered page

Inspect a narrow and a wide viewport. Confirm the opening still communicates its point, the primary action remains reachable, and imagery leaves text legible. Follow the main journey with keyboard navigation and reduced motion. Check that media occupies stable space while loading and that its fallback still conveys the section's purpose. Use [browser verification](browser-verification.md) for the full checks.

## Credits

- Adapted visual direction, typography, and critique principles from [Anthropic frontend-design 1.1.1](https://github.com/anthropics/claude-plugins-official/tree/73c8cf3ea7e296057b467990f2f5d61b4c922260/plugins/frontend-design).
- Adapted content-led page plans, imagery, and review practices from [Taste Skill 2.5.1 by Leonxlnx](https://github.com/Leonxlnx/taste-skill/tree/6c0b5c78f5d31776e2210305abaa210cdc0030bf).
