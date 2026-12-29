<div align="center">

# ox_inventory

A complete and modern inventory system for FiveM, providing a flexible slot-based inventory with support for shops, stashes, crafting, and vehicle storage.

[![](https://img.shields.io/github/downloads/overextended/ox_inventory/total?style=for-the-badge&logo=github)](https://github.com/overextended/ox_inventory/releases/latest/download/ox_inventory.zip)
[![](https://img.shields.io/github/downloads/overextended/ox_inventory/latest/total?style=for-the-badge&logo=github)](https://github.com/overextended/ox_inventory/releases/latest/download/ox_inventory.zip)
[![](https://img.shields.io/github/v/release/overextended/ox_inventory?style=for-the-badge&logo=github)](https://github.com/overextended/ox_inventory/releases/latest/)\
[![](https://badges.5metrics.dev/ox_inventory/serverRank.svg?style=for-the-badge)](https://5metrics.dev/resource/ox_inventory)
[![](https://badges.5metrics.dev/ox_inventory/servers.svg?style=for-the-badge)](https://5metrics.dev/resource/ox_inventory)
[![](https://badges.5metrics.dev/ox_inventory/players.svg?style=for-the-badge)](https://5metrics.dev/resource/ox_inventory)

Refer to [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution guidelines and to see our Contributor License Agreement.\
Refer to [NOTICE.md](./NOTICE.md) for additional information and legal notices.

</div>

## 📚 Documentation

https://overextended.dev/docs/ox_inventory

## 💾 Download

https://github.com/overextended/ox_inventory/releases/latest/download/ox_inventory.zip

## Supported frameworks

We do not guarantee compatibility or support for third-party resources.

- [ox_core](https://github.com/overextended/ox_core)
- [esx](https://github.com/esx-framework/esx_core)
- [qbox](https://github.com/Qbox-project/qbx_core)
- [nd_core](https://github.com/ND-Framework/ND_Core)

## ✨ Features

- Server-side security ensures interactions with items, shops, and stashes are all validated.
- Logging for important events, such as purchases, item movement, and item creation or removal.
- Supports player-owned vehicles, licenses, and group systems implemented by frameworks.
- Fully synchronised, allowing multiple players to [access the same inventory](https://user-images.githubusercontent.com/65407488/230926091-c0033732-d293-48c9-9d62-6f6ae0a8a488.mp4).

### Items

- Inventory items are stored per-slot, with customisable metadata to support item uniqueness.
- Overrides default weapon-system with weapons as items.
- Weapon attachments and ammo system, including special ammo types.
- Durability, allowing items to be depleted or removed overtime.
- Internal item system provides secure and easy handling for item use effects.
- Compatibility with 3rd party framework item registration.

### Hotbar in police cars

In the front seats of an emergency vehicle, while Jace's Lighting System (JLS) is running, the hotbar moves from `1`-`5` to `6`-`0`. Players can change those keys in their FiveM key bindings.

- `/hotbarshift` turns this off or on for the player, and is remembered.
- While the radar ([seeker_dual](https://github.com/Decerim/seeker_dual)) is on, these keys belong to it. Numpad `/` hands them to the hotbar and back.
- JLS can't be asked which vehicles it is set up for. List exceptions by spawn name, `true` to move the hotbar and `false` to leave it: `setr inventory:hotbarshiftmodels '{"fbi3": true, "firetruk": false}'`
- Any running resource with "jls" in its name counts as JLS. If yours is called something else: `setr inventory:hotbarshiftresource "my_lights"`

### Long gun sling

Players can carry one long gun, in a dedicated slot below their inventory. It hangs across their chest, where everyone can see it, until they draw it with `6` (can be changed in the FiveM key bindings).

- Weapons using rifle, shotgun, sniper or musket ammo are long guns, except the sawn-off and double barrel shotguns. To change one, add `longgun = true` or `longgun = false` to it in `data/weapons.lua`.
- Long guns can't be put in bags, unless the bag has a whitelist which includes the weapon.
- Players who already had several keep them, but can only use the one on the sling, and can't pick up another until the rest are gone.
- To adjust how the weapon hangs, set its bone, offset and rotation. This can be done while playing: `setr inventory:slingposition "[24818, 0.05, 0.2, 0.0, 0.0, -40.0, 180.0]"`
- To turn this off: `setr inventory:sling false`

### Shops

- Restricted access based on groups and licenses.
- Support different currency for items (black money, poker chips, etc).

### Stashes

- Personal stashes, linking a stash with a specific identifier or creating per-player instances.
- Restricted access based on groups.
- Registration of new stashes from any resource.
- Containers allow access to stashes when using an item, like a paperbag or backpack.
- Access gloveboxes and trunks for any vehicle.
- Random item generation inside dumpsters and unowned vehicles.
