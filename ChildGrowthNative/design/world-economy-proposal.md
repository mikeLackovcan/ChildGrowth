# My World · Run a little town

Branch design proposal. Prices and quantities are playtest values.

## The first two minutes

A neighbor walks up to the child's home with a picture of a toy boat. Tap the porch workbench, choose the boat, then drag it to the neighbor or tap Deliver. The neighbor walks away carrying it. The till shows three Town Coins. The child can open the map edge and see exactly what those three coins bought toward the next patch of land. The picnic can appear later as one café order among many.

## Which buildings do what?

- **Home and porch stall.** Pick one of two picture orders. Assemble a kite or toy boat by matching two large pieces. A starter sale earns 3 Town Coins and uses one order. The porch is part of the existing home, so it works even on a full map.
- **Bakery.** Choose a loaf shape, slide it into the oven and take it to the customer for 6 coins. A filled shelf also lets the baker sell the next order automatically while the child is away. Show the customer, item and price before baking.
- **Art studio.** Choose a color and stamp a sign. Sell it for 6 coins or keep it and hang it over a shop door. Keeping it spends that order but leaves a visible creation in town.
- **Café.** Make a drink for 6 coins. If a bakery has prepared a loaf, serve it with the drink for 10 coins total using one café order. Reserve the loaf for the café so the bakery cannot also sell it. A standalone bakery sale plus a separate café sale earns 12 but uses two customer orders. This makes the combo a real choice.
- **Library.** Match a book cover to a neighbor's picture request. Returning the book opens a new illustrated page for the town album. A useful public building can reward curiosity without every tap becoming a sale.
- **Park and homes.** Place benches, choose where residents gather and watch them use what was built. Give neighbors recognizable favorite shops so the same streets feel inhabited. No rent collection or penalties for absent children.

## Where the money comes from

Keep the avatar wallet and family reward targets as they are. Build Power buys buildings and upgrades. Introduce one separate town wallet, **Town Coins**, used for land and optional decorations. Show Power only in construction and Town Coins only at tills, decorations and the land office.

Give each child two starter customer orders once. A distinct completed regular quest adds one more, up to four new orders per local day. Bank up to eight; unused orders and existing Town Coins persist. Any shop can use a banked order. A manual sale pays the same as an automatic sale. To run a shop while away, choose an item and stock the shelf: one item plus one reserved order produces one sale after 30 minutes. Stocking reserves that order immediately. Limit each starter shop to two stocked items. On return, show what sold, then collect the till in one tap. No hourly visits, loss, interest or unlimited income from reopening the app. Building levels can add shelf space or recipes. Validate these limits with families before release.

## How the map grows

Keep the ten current plot IDs and their positions. Preview a neighboring district across a bridge. A 60-coin Meadow adds six plots; later, a 120-coin Riverside adds eight. With two starter orders and four quests per day, a child making only porch sales can reach Meadow on day five. At a bakery paying six per order, ten sales cover it. Actual pace depends on which shop the child builds and what they choose to spend.

Prototype districts as adjoining map panels reached by tapping a bridge or swiping, with a small overview to jump home. Keep buildings at today's readable scale. Each district gets its own terrain art and plot IDs. Preview the plot count and exact price before purchase. Charge and unlock together once; moving a building between unlocked plots is free. Existing families can expand even if every original plot is occupied.

## What a parent might buy later

First make earned expansion fun on its own. Later consider a one-time themed world, such as Harbor Island with a ferry and lighthouse, available through the signed-in parent's Family area. Give it extra space and distinctive things to build. Keep everyday shop earnings and the two earned districts available to every family. Decide whether the purchase covers all siblings before pricing it; my recommendation is family-wide access with each child designing their own island. Confirm on the parent screen what is included and restore access on a replacement device. Keep purchase prompts off children's maps.

## First prototype and checks

Start with Home, one bakery, the town till and the six-plot Meadow. Reuse the existing hero, storefront art and tap/drag controls. Add a shop sign, product sprite and customer walk from door to counter. Show one picture order at a time, a price and a single next action. Support tap-only play, reduced motion, and short accessible labels in EN/CS/ES/DE.

Version existing world saves. Keep placements, levels and spent Power. Scope wallets, orders, inventory and land to each child. Record sales, quest awards and purchases with stable IDs and atomic balance checks. Persist offline actions and reconcile once across devices; never award a second order for undoing and rechecking a quest. Check an offline sale, two devices collecting the same till, two devices buying the same Meadow, sibling switching, a full legacy map and recovery on a replacement phone.

Ask a younger child to sell one toy and point to what they are saving for. Ask an older child whether to sell a loaf now or reserve it for the café, and why. Use those observations to decide whether the next investment is another shop, a clearer map edge, or a better way to see the till.

## Goal: a working 20-building economy

Create an initial roster of 20 interactive buildings, including homes, shops and an electricity company. Connect them through goods, services and Town Coin payments. Each day the child's household earns income and pays the electricity company a bill. Show income, bill and coins kept together; balance the starter household so it can save toward land after paying for power. This is planned work, not implemented behavior.
