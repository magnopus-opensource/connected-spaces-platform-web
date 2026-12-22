import { describe, it, expect, beforeAll } from 'vitest';
import type {
  LogSystem,
  MainModule,
  MultiplayerConnection,
  NetworkEventBus,
  SpaceSystem,
  UserSystem
} from 'connected-spaces-platform-bindings';
import {
  createTestSpace,
  enterOnlineSpace,
  generatedTestAccountPassword,
  generateTestSpaceName,
  initCsp,
  loginTestUser,
  makeTestUser,
  registerLogSystemCallback,
  until
} from '../testUtils';

describe('CSP Space Integration Tests', () => {
  let csp: MainModule;

  let spaceSystem: SpaceSystem;
  let userSystem: UserSystem;
  let logSystem: LogSystem;
  let multiplayerConnection: MultiplayerConnection;
  let eventBus: NetworkEventBus;

  beforeAll(async () => {
    csp = await initCsp();

    const systemsManager = csp.SystemsManager.get();

    let userSystemOrNull = systemsManager.getUserSystem();
    if (userSystemOrNull === null) {
      throw new Error('Could not get UserSystem');
    } else {
      userSystem = userSystemOrNull;
    }

    let spaceSystemOrNull = systemsManager.getSpaceSystem();
    if (spaceSystemOrNull === null) {
      throw new Error('Could not get SpaceSystem');
    } else {
      spaceSystem = spaceSystemOrNull;
    }

    let logSystemOrNull = systemsManager.getLogSystem();
    if (logSystemOrNull === null) {
      throw new Error('Could not get LogSystem');
    } else {
      logSystem = logSystemOrNull;
    }

    let multiplayerConnectionOrNull = systemsManager.getMultiplayerConnection();
    if (multiplayerConnectionOrNull === null) {
      throw new Error('Could not get MultiplayerConnection');
    } else {
      multiplayerConnection = multiplayerConnectionOrNull;
    }

    let eventBusOrNull = systemsManager.getEventBus();
    if (eventBusOrNull === null) {
      throw new Error('Could not get EventBus');
    } else {
      eventBus = eventBusOrNull;
    }

    registerLogSystemCallback(csp);
  });

  afterEach(async () => {
    using loginState = userSystem.getLoginState();

    if (loginState.loginStateValue === csp.ELoginState.LoggedIn) {
      using logoutResult = await userSystem.logout();

      expect(logoutResult.resultCode).toBe(csp.EResultCode.Success);
    }
  });

  afterAll(() => {
    expect(csp.CSPFoundation.shutdown()).toBe(true);
  });

  //================================================================================================

  it('Create a space', async ({ task }) => {
    // Create a test user and log in
    using userProfile = await makeTestUser(userSystem);

    await loginTestUser(csp, userSystem, multiplayerConnection, userProfile.email);

    // ------ Create a test space ------

    const spaceName = generateTestSpaceName();
    const spaceDescription = `WASM Test - ${task.name}`;

    using spaceResult = await spaceSystem.createSpace(
      spaceName,
      spaceDescription,
      csp.SpaceAttributes.Public,
      undefined,
      new Map<string, string>()
    );

    expect(spaceResult.resultCode).toBe(csp.EResultCode.Success);

    using space = spaceResult.getSpace();

    expect(space.id).not.toBe('');
    expect(space.name).toBe(spaceName);
    expect(space.attributes).toBe(csp.SpaceAttributes.Public);
    expect(space.ownerId).toBe(userProfile.userId);
    expect(space.description).toBe(spaceDescription);

    // Clean up by deleting the created space

    using spaceDeletionResult = await spaceSystem.deleteSpace(space.id);
    expect(spaceDeletionResult.resultCode).toBe(csp.EResultCode.Success);
  });

  it('Update space metadata', async ({ task }) => {
    // Create a test user and log in
    using userProfile = await makeTestUser(userSystem);

    using loginResult = await userSystem.login(userProfile.email, generatedTestAccountPassword, true, true);
    expect(loginResult.resultCode).toBe(csp.EResultCode.Success);

    // Create a test space
    const spaceName = generateTestSpaceName();
    const spaceDescription = `WASM Test - ${task.name}`;

    using spaceResult = await spaceSystem.createSpace(
      spaceName,
      spaceDescription,
      csp.SpaceAttributes.Public,
      undefined,
      new Map<string, string>()
    );

    expect(spaceResult.resultCode).toBe(csp.EResultCode.Success);

    using space = spaceResult.getSpace();

    // ------ Update the space metadata ------

    const newSpaceMetadata = new Map<string, string>([
      ['testKey1', 'value1'],
      ['testKey2', 'value2']
    ]);

    using spaceUpdateResult = await spaceSystem.updateSpaceMetadata(space.id, newSpaceMetadata);
    expect(spaceUpdateResult.resultCode).toBe(csp.EResultCode.Success);

    using spaceMetadataResult = await spaceSystem.getSpaceMetadata(space.id);
    expect(spaceMetadataResult.resultCode).toBe(csp.EResultCode.Success);

    const updatedSpaceMetadata = spaceMetadataResult.metadata;
    expect(csp.mapEquals(updatedSpaceMetadata, newSpaceMetadata)).toEqual(true);

    // Clean up by deleting the created space
    using spaceDeletionResult = await spaceSystem.deleteSpace(space.id);
    expect(spaceDeletionResult.resultCode).toBe(csp.EResultCode.Success);
  });

  it('Update space geo-location', async ({ task }) => {
    // Create a test user and log in
    using userProfile = await makeTestUser(userSystem);

    await loginTestUser(csp, userSystem, multiplayerConnection, userProfile.email);

    // Create a test space
    const spaceName = generateTestSpaceName();
    const spaceDescription = `WASM Test - ${task.name}`;

    using spaceResult = await spaceSystem.createSpace(
      spaceName,
      spaceDescription,
      csp.SpaceAttributes.Public,
      undefined,
      new Map<string, string>()
    );

    expect(spaceResult.resultCode).toBe(csp.EResultCode.Success);

    using space = spaceResult.getSpace();

    // ------ Update the space geo-location ------

    using spaceGeoLocation = csp.GeoLocation.create();
    spaceGeoLocation.latitude = 55.86126016;
    spaceGeoLocation.longitude = -4.25066902;

    using spaceUpdateGeoLocationResult = await spaceSystem.updateSpaceGeoLocation(space.id, spaceGeoLocation, 180);
    expect(spaceUpdateGeoLocationResult.resultCode).toBe(csp.EResultCode.Success);

    using spaceGeoLocationResult = await spaceSystem.getSpaceGeoLocation(space.id);
    expect(spaceGeoLocationResult.resultCode).toBe(csp.EResultCode.Success);

    using updatedSpaceGeoLocation = spaceGeoLocationResult.getSpaceGeoLocation();
    using updateSpaceLocation = updatedSpaceGeoLocation.getLocation();
    expect(updateSpaceLocation.latitude).toBeCloseTo(spaceGeoLocation.latitude);
    expect(updateSpaceLocation.longitude).toBeCloseTo(spaceGeoLocation.longitude);
    expect(updatedSpaceGeoLocation.orientation).toBeCloseTo(180);

    // Clean up by deleting the created space
    using spaceDeletionResult = await spaceSystem.deleteSpace(space.id);
    expect(spaceDeletionResult.resultCode).toBe(csp.EResultCode.Success);
  });

  it('Enter and exit a space', async ({ task }) => {
    // Create a test user and log in
    using userProfile = await makeTestUser(userSystem);

    await loginTestUser(csp, userSystem, multiplayerConnection, userProfile.email);

    // Create a test space
    const spaceName = generateTestSpaceName();
    const spaceDescription = `WASM Test - ${task.name}`;

    using spaceResult = await spaceSystem.createSpace(
      spaceName,
      spaceDescription,
      csp.SpaceAttributes.Public,
      undefined,
      new Map<string, string>()
    );
    expect(spaceResult.resultCode).toBe(csp.EResultCode.Success);

    using space = spaceResult.getSpace();

    // ------ Enter the space ------

    using realtimeEngine = csp.OnlineRealtimeEngine.create(multiplayerConnection, logSystem, eventBus);

    realtimeEngine.setEntityFetchCompleteCallback((entityCount: number) => {
      // Do nothing for now
    });

    using enterResult = await spaceSystem.enterSpace(space.id, realtimeEngine);
    expect(enterResult.resultCode).toBe(csp.EResultCode.Success);

    // ------ Exit the space ------

    using exitResult = await spaceSystem.exitSpace();
    expect(exitResult.resultCode).toBe(csp.EResultCode.Success);

    // Clean up by deleting the created space
    using spaceDeletionResult = await spaceSystem.deleteSpace(space.id);
    expect(spaceDeletionResult.resultCode).toBe(csp.EResultCode.Success);
  });

  it('Precache a space, and transition to it and back', async () => {
    using userProfile = await makeTestUser(userSystem);
    await loginTestUser(csp, userSystem, multiplayerConnection, userProfile.email);

    using spaceA = await createTestSpace(csp, spaceSystem);
    using spaceB = await createTestSpace(csp, spaceSystem);

    const transform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 }
    };

    // Put an entity in space B, then leave
    {
      using engine = await enterOnlineSpace(csp, spaceSystem, multiplayerConnection, logSystem, eventBus, spaceB);
      using entity = await engine.createEntity('EntityB', transform);
      expect(entity).not.toBeNull();

      using exitResult = await spaceSystem.exitSpace();
      expect(exitResult.resultCode).toBe(csp.EResultCode.Success);
    }

    // Enter space A. The current space must have finished fetching before a transition is allowed.
    using engineA = csp.OnlineRealtimeEngine.create(multiplayerConnection, logSystem, eventBus);
    let fetchesA = 0;
    engineA.setEntityFetchCompleteCallback(() => {
      fetchesA++;
    });

    using enterResult = await spaceSystem.enterSpace(spaceA.id, engineA);
    expect(enterResult.resultCode).toBe(csp.EResultCode.Success);
    await until(() => fetchesA === 1);

    using entityA = await engineA.createEntity('EntityA', transform);
    expect(entityA).not.toBeNull();
    expect(engineA.isPrecached).toBe(false);

    // ------ Precache space B whilst in space A ------

    using engineB = csp.OnlineRealtimeEngine.create(multiplayerConnection, logSystem, eventBus);
    let fetchesB = 0;
    const createdInB: string[] = [];
    engineB.setEntityFetchCompleteCallback(() => {
      fetchesB++;
    });
    engineB.setRemoteEntityCreatedCallback((entity) => {
      createdInB.push(entity?.getName() ?? '');
    });

    // Can't transition to an engine that hasn't been precached
    await expect(spaceSystem.transitionToSpace(spaceB.id, engineB)).rejects.toMatchObject({
      resultCode: csp.EResultCode.Failed
    });

    using precacheResult = await spaceSystem.precacheSpace(spaceB.id, engineB);
    expect(precacheResult.resultCode).toBe(csp.EResultCode.Success);

    expect(engineB.isPrecached).toBe(true);
    expect(engineB.numEntities).toBe(1);
    expect(engineB.findSpaceEntity('EntityB')).not.toBeNull();
    expect(createdInB).toEqual(['EntityB']);
    expect(fetchesB).toBe(0);

    // Still in space A
    {
      using currentSpace = spaceSystem.getCurrentSpace();
      expect(currentSpace.id).toBe(spaceA.id);
    }

    // ------ Transition to space B ------

    using toBResult = await spaceSystem.transitionToSpace(spaceB.id, engineB);
    expect(toBResult.resultCode).toBe(csp.EResultCode.Success);
    await until(() => fetchesB === 1);

    {
      using currentSpace = spaceSystem.getCurrentSpace();
      expect(currentSpace.id).toBe(spaceB.id);
    }

    expect(engineB.isPrecached).toBe(false);
    expect(createdInB).toEqual(['EntityB']); // Not created again

    // Space A can still be rendered
    expect(engineA.isPrecached).toBe(true);
    expect(engineA.findSpaceEntity('EntityA')).not.toBeNull();

    // ------ Transition back to space A ------

    using toAResult = await spaceSystem.transitionToSpace(spaceA.id, engineA);
    expect(toAResult.resultCode).toBe(csp.EResultCode.Success);
    await until(() => fetchesA === 2);

    {
      using currentSpace = spaceSystem.getCurrentSpace();
      expect(currentSpace.id).toBe(spaceA.id);
    }

    expect(engineA.isPrecached).toBe(false);
    expect(engineA.findSpaceEntity('EntityA')).not.toBeNull();
    expect(engineB.isPrecached).toBe(true);

    // Clean up
    using exitResult = await spaceSystem.exitSpace();
    expect(exitResult.resultCode).toBe(csp.EResultCode.Success);

    using deleteAResult = await spaceSystem.deleteSpace(spaceA.id);
    expect(deleteAResult.resultCode).toBe(csp.EResultCode.Success);
    using deleteBResult = await spaceSystem.deleteSpace(spaceB.id);
    expect(deleteBResult.resultCode).toBe(csp.EResultCode.Success);
  });
});
