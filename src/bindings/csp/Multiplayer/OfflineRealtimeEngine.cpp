#include "../../containers/List.h"
#include "../../containers/String.h"

#include "CSP/Common/Interfaces/IRealtimeEngine.h"
#include "CSP/Common/List.h"
#include "CSP/Common/String.h"
#include "CSP/Common/Systems/Log/LogSystem.h"
#include "CSP/Multiplayer/CSPSceneDescription.h"
#include "CSP/Multiplayer/OfflineRealtimeEngine.h"

#include "emscripten/bind.h"
#include <cstdint>

EMSCRIPTEN_BINDINGS(CSPOfflineRealtimeEngine)
{
    emscripten::class_<csp::multiplayer::OfflineRealtimeEngine, emscripten::base<csp::common::IRealtimeEngine>>("OfflineRealtimeEngine")
        .class_function(
            "create(logSystem)", +[](csp::common::LogSystem& logSystem) { return new csp::multiplayer::OfflineRealtimeEngine(logSystem); },
            emscripten::allow_raw_pointers(), emscripten::nonnull<emscripten::ret_val>())
        .class_function(
            "createWithJsonSchemas(logSystem, jsonSchemas)",
            +[](csp::common::LogSystem& logSystem, const csp::common::List<csp::common::String>& jsonSchemas) {
                return new csp::multiplayer::OfflineRealtimeEngine(logSystem, jsonSchemas);
            },
            emscripten::allow_raw_pointers(), emscripten::nonnull<emscripten::ret_val>())
        .class_function(
            "createFromSceneDescription(sceneDescription, logSystem)",
            +[](const csp::multiplayer::CSPSceneDescription& sceneDescription, csp::common::LogSystem& logSystem) {
                return new csp::multiplayer::OfflineRealtimeEngine(sceneDescription, logSystem);
            },
            emscripten::allow_raw_pointers(), emscripten::nonnull<emscripten::ret_val>())
        .class_function(
            "createFromSceneDescriptionWithJsonSchemas(sceneDescription, logSystem, jsonSchemas)",
            +[](const csp::multiplayer::CSPSceneDescription& sceneDescription, csp::common::LogSystem& logSystem,
                 const csp::common::List<csp::common::String>& jsonSchemas) {
                return new csp::multiplayer::OfflineRealtimeEngine(sceneDescription, logSystem, jsonSchemas);
            },
            emscripten::allow_raw_pointers(), emscripten::nonnull<emscripten::ret_val>())
        .class_function(
            "localClientId", +[]() { return csp::multiplayer::OfflineRealtimeEngine::LocalClientId(); });
}
