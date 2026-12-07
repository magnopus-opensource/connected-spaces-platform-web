#include "../../../containers/String.h"

#include "CSP/Common/String.h"
#include "CSP/Multiplayer/Script/ScriptSystem.h"

#include "emscripten/bind.h"
#include <cstdint>

EMSCRIPTEN_BINDINGS(CSPScriptSystem)
{
    emscripten::class_<csp::multiplayer::ScriptSystem>("ScriptSystem")
        .function("initialise", &csp::multiplayer::ScriptSystem::Initialise)
        .function("shutdown", &csp::multiplayer::ScriptSystem::Shutdown)
        .function("runScript(contextId, scriptText)", &csp::multiplayer::ScriptSystem::RunScript)
        .function("runScriptFile(contextId, scriptFilePath)", &csp::multiplayer::ScriptSystem::RunScriptFile);
}
