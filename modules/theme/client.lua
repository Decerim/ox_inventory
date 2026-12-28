if not lib then return end

-- Keeps the inventory UI on the player's lation_ui theme, when that resource is running.
-- https://lationscripts.com/docs/ui/theming

local currentTheme

---@param theme table? nil means lation_ui is using its built-in defaults
local function sendTheme(theme)
    SendNUIMessage({ action = 'setTheme', data = theme or false })
end

-- Fires on theme edits and when the server theme first reaches the client, so
-- it also covers lation_ui starting (or restarting) after ox_inventory.
AddEventHandler('lation_ui:themeChanged', function(theme)
    currentTheme = theme

    if client.uiLoaded then sendTheme(theme) end
end)

CreateThread(function()
    while not client.uiLoaded do Wait(50) end

    if not currentTheme and GetResourceState('lation_ui') == 'started' then
        -- older versions of lation_ui do not have this export
        local success, theme = pcall(function() return exports.lation_ui:getTheme() end)

        if success then currentTheme = theme end
    end

    if currentTheme then sendTheme(currentTheme) end
end)
