if not lib then return end

-- Long guns can't go in a player's pockets, only in a dedicated slot, which slings them across the chest.

local Sling = {}

---Far above any normal slot, so that changing inventory:slots never moves it. It is saved with the player's items.
Sling.slot = 1000

---Unset when slings are disabled.
shared.slingslot = GetConvarBool('inventory:sling', true) and Sling.slot or nil

---Weapons using this ammo are long guns, which includes weapons added to a server with the standard ammo types.
local ammoTypes = {
	['ammo-rifle'] = true,
	['ammo-rifle2'] = true,
	['ammo-shotgun'] = true,
	['ammo-beanbag'] = true,
	['ammo-sniper'] = true,
	['ammo-heavysniper'] = true,
	['ammo-musket'] = true,
}

---Weapons which don't follow the rule above.
local exceptions = {
	WEAPON_SAWNOFFSHOTGUN = false,
	WEAPON_DBSHOTGUN = false,
	WEAPON_GUSENBERG = true,
}

---Setting `longgun` to true or false on a weapon in data/weapons.lua takes priority.
---@param weapon OxWeapon
---@return boolean
function Sling.IsLongGun(weapon)
	if weapon.longgun ~= nil then return weapon.longgun and true or false end

	local exception = exceptions[weapon.name]

	if exception ~= nil then return exception end

	return ammoTypes[weapon.ammoname] or false
end

---What other players need to know to display the weapon.
---@param item SlotWithItem?
---@return { name: string, components: string[]?, tint: number? }?
function Sling.GetAppearance(item)
	if not item?.name then return end

	local metadata = item.metadata or {}
	local components = metadata.components

	return {
		name = item.name,
		components = components and next(components) and components or nil,
		tint = metadata.tint,
	}
end

---@return string
function Sling.GetSignature(appearance)
	if not appearance then return '' end

	return ('%s:%s:%s'):format(appearance.name, appearance.tint or '', table.concat(appearance.components or {}, ','))
end

return Sling
