if not lib then return end

local Sling = require 'modules.sling.shared'
local Items = require 'modules.items.client'
local Utils = require 'modules.utils.client'

-- Let the server know when the slung weapon changes, or is drawn or put away.

local drawnSlot
local lastSignature = ''

local function checkSling()
	if not shared.slingslot or not PlayerData.inventory then return end

	local item = drawnSlot ~= shared.slingslot and PlayerData.inventory[shared.slingslot] or nil
	local signature = Sling.GetSignature(Sling.GetAppearance(item))

	if signature == lastSignature then return end

	lastSignature = signature
	TriggerServerEvent('ox_inventory:updateSling')
end

AddEventHandler('ox_inventory:updateInventory', checkSling)

AddEventHandler('ox_inventory:currentWeapon', function(weapon)
	drawnSlot = weapon?.slot
	checkSling()
end)

AddEventHandler('ox_inventory:setPlayerInventory', function()
	drawnSlot = nil
	lastSignature = ''
end)

-- Display the slung weapon of every nearby player.

---@class SlungWeapon
---@field appearance table?
---@field object number?
---@field ped number?

---@type table<number, SlungWeapon>
local players = {}

---Bone, offset and rotation. The muzzle points down, towards the left hip.
local defaultPosition = { 24818, 0.05, 0.2, 0.0, 0.0, -40.0, 180.0 }
local position = defaultPosition
local positionConvar

---The position is read again while running, so it can be adjusted from the server console.
---@return boolean? changed
local function refreshPosition()
	local value = GetConvar('inventory:slingposition', '')

	if value == positionConvar then return end

	positionConvar = value
	position = defaultPosition

	if value ~= '' then
		local success, custom = pcall(json.decode, value)
		local valid = success and type(custom) == 'table' and #custom == 7

		for i = 1, valid and 7 or 0 do
			custom[i] = tonumber(custom[i])
			valid = valid and custom[i] ~= nil
		end

		if valid then
			position = custom
			position[1] = math.floor(position[1])
		else
			warn('inventory:slingposition should look like [24818, 0.05, 0.2, 0.0, 0.0, -40.0, 180.0]')
		end
	end

	return true
end

---@param slung SlungWeapon
local function removeObject(slung)
	if slung.object and DoesEntityExist(slung.object) then Utils.DeleteEntity(slung.object) end

	slung.object = nil
	slung.ped = nil
end

---@param object number
---@param ped number
local function attach(object, ped)
	AttachEntityToEntity(object, ped, GetPedBoneIndex(ped, position[1]),
		position[2] + 0.0, position[3] + 0.0, position[4] + 0.0,
		position[5] + 0.0, position[6] + 0.0, position[7] + 0.0,
		true, true, false, true, 2, true)
end

---@param check fun(): boolean
---@return boolean
local function waitUntil(check)
	local timeout = GetGameTimer() + 5000

	while not check() do
		if GetGameTimer() > timeout then return false end
		Wait(0)
	end

	return true
end

---@param slung SlungWeapon
---@param ped number
local function createObject(slung, ped)
	local appearance = slung.appearance
	local weapon = appearance and Items[appearance.name]

	if not weapon?.hash then return end

	RequestWeaponAsset(weapon.hash, 31, 0)

	if not waitUntil(function() return HasWeaponAssetLoaded(weapon.hash) end) then
		RemoveWeaponAsset(weapon.hash)
		slung.appearance = nil
		return warn(("unable to display '%s' on a sling (its model did not load)"):format(appearance.name))
	end

	local components, models = {}, {}
	local hasMagazine = false

	local function loadComponent(component)
		if not DoesWeaponTakeWeaponComponent(weapon.hash, component) then return false end

		local model = GetWeaponComponentTypeModel(component)
		local loaded = model == 0

		if not loaded and IsModelInCdimage(model) then
			RequestModel(model)
			models[#models + 1] = model
			loaded = waitUntil(function() return HasModelLoaded(model) end)
		end

		if loaded then components[#components + 1] = component end

		return true
	end

	for _, name in ipairs(appearance.components or {}) do
		local item = Items[name]

		for _, component in ipairs(item?.client?.component or {}) do
			if loadComponent(component) then
				hasMagazine = hasMagazine or item.type == 'magazine'
				break
			end
		end
	end

	if not hasMagazine then
		loadComponent(joaat(('%s_CLIP_01'):format(weapon.model:gsub('WEAPON_', 'COMPONENT_'))))
	end

	-- The weapon may have been put away, or the player left, while the models were loading
	if slung.appearance == appearance and DoesEntityExist(ped) then
		local coords = GetEntityCoords(ped)
		local object = CreateWeaponObject(weapon.hash, 0, coords.x, coords.y, coords.z, true, 1.0, 0)

		if object ~= 0 then
			if appearance.tint then SetWeaponObjectTintIndex(object, appearance.tint) end

			for i = 1, #components do
				GiveWeaponComponentToWeaponObject(object, components[i])
			end

			SetEntityCollision(object, false, false)
			attach(object, ped)

			slung.object = object
			slung.ped = ped
		end
	end

	for i = 1, #models do SetModelAsNoLongerNeeded(models[i]) end

	RemoveWeaponAsset(weapon.hash)
end

---@param slung SlungWeapon
---@param ped number
---@param moved boolean?
local function updatePlayer(slung, ped, moved)
	local object = slung.object

	if object and (slung.ped ~= ped or not DoesEntityExist(object) or not IsEntityAttachedToEntity(object, ped)) then
		removeObject(slung)
		object = nil
	end

	if not slung.appearance then return end

	if not object then
		createObject(slung, ped)
		object = slung.object

		if not object then return end
	elseif moved then
		attach(object, ped)
	end

	-- Attached objects stay visible when the player doesn't, which would give away invisible staff
	local visible = IsEntityVisible(ped)

	if IsEntityVisible(object) ~= visible then SetEntityVisible(object, visible, false) end

	local alpha = GetEntityAlpha(ped)

	if GetEntityAlpha(object) ~= alpha then
		if alpha == 255 then ResetEntityAlpha(object) else SetEntityAlpha(object, alpha, false) end
	end
end

if shared.slingslot then
	---@diagnostic disable-next-line: param-type-mismatch
	AddStateBagChangeHandler('sling', nil, function(bagName, _, value)
		local serverId = tonumber(bagName:match('^player:(%d+)$'))
		local slung = serverId and players[serverId]

		-- Players who aren't nearby are read once they are
		if not slung then return end

		slung.appearance = value or nil
		removeObject(slung)
	end)

	CreateThread(function()
		while true do
			local moved = refreshPosition()
			local nearby = {}

			for _, playerId in ipairs(GetActivePlayers()) do
				local serverId = GetPlayerServerId(playerId)
				local ped = GetPlayerPed(playerId)

				if serverId > 0 and ped ~= 0 then
					nearby[serverId] = true

					if not players[serverId] then
						players[serverId] = { appearance = Player(serverId).state.sling or nil }
					end

					updatePlayer(players[serverId], ped, moved)
				end
			end

			for serverId, slung in pairs(players) do
				if not nearby[serverId] then
					slung.appearance = nil
					removeObject(slung)
					players[serverId] = nil
				end
			end

			Wait(250)
		end
	end)

	AddEventHandler('onResourceStop', function(resource)
		if resource ~= shared.resource then return end

		for _, slung in pairs(players) do removeObject(slung) end
	end)
end
