if not lib then return end

-- Moves the hotbar from 1-5 to 6-0 in police cars, where the lighting script uses the first keys.
-- The keys are shared with the radar (seeker_dual), which has them while it is switched on.

local kvpDisabled = 'hotbarshift:disabled'
local disabled = GetResourceKvpInt(kvpDisabled) == 1
local models = {}

for model, shift in pairs(client.hotbarshiftmodels) do
	models[tonumber(model) or joaat(model)] = shift
end

---Without a configured name, any running resource with "jls" in its name counts, as the folder is often renamed.
local function isLightingRunning()
	if client.hotbarshiftresource ~= '' then
		return GetResourceState(client.hotbarshiftresource) == 'started'
	end

	for i = 0, GetNumResources() - 1 do
		local name = GetResourceByFindIndex(i)

		if name and name:lower():find('jls', 1, true) and GetResourceState(name) == 'started' then return true end
	end

	return false
end

local Hotbar = {}

---Whether the hotbar is on the second set of keys, for whoever sits in the front of a car with the lighting script.
---JLS can't be asked which cars it is set up for, so that is every emergency vehicle unless listed otherwise.
function Hotbar.IsShifted()
	local vehicle = cache.vehicle

	if disabled or not vehicle or (cache.seat ~= -1 and cache.seat ~= 0) then return false end

	local shift = models[GetEntityModel(vehicle)]

	if shift == nil then shift = GetVehicleClass(vehicle) == 18 end

	return shift and isLightingRunning()
end

---Whether a hotbar key may be used now.
---@param shiftedKey boolean is it one of the second set
function Hotbar.CanUseKey(shiftedKey)
	if Hotbar.IsShifted() ~= shiftedKey then return false end

	return not shiftedKey or not LocalPlayer.state.seekerHasKeys
end

RegisterCommand('hotbarshift', function()
	disabled = not disabled
	SetResourceKvpInt(kvpDisabled, disabled and 1 or 0)
	lib.notify({
		id = 'hotbar_shift',
		type = 'info',
		title = locale('hotbar_shift'),
		description = locale(disabled and 'hotbar_shift_off' or 'hotbar_shift_on'),
	})
end, false)

return Hotbar
