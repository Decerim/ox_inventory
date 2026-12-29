if not lib then return end

local Inventory = require 'modules.inventory.server'
local Sling = require 'modules.sling.shared'

---Shows the slung weapon to every player, unless its owner has it in their hands.
---@param inv OxInventory
local function updateSling(inv)
	local item = inv.slingSlot and inv.weapon ~= inv.slingSlot and inv.items[inv.slingSlot] or nil
	local appearance = Sling.GetAppearance(item)
	local signature = Sling.GetSignature(appearance)

	if inv.slingSignature == signature then return end

	inv.slingSignature = signature
	Player(inv.id).state:set('sling', appearance, true)
end

---Only says that something changed; what to display is decided here.
RegisterNetEvent('ox_inventory:updateSling', function()
	local inv = Inventory(source)

	if inv and inv.player then updateSling(inv) end
end)

return updateSling
