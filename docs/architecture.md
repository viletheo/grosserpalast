# Architecture

This is the architecture of the client and of what it shares with the server. The server follows the same rules, but its code is not in this repository.

The project uses a strict layered architecture. It rests on three rules:

1. **Execution is centralized in `runtime`.** Every other file only exports elements.
2. **Each file is homogeneous.** Everything in it is the same kind of element.
3. **Each layer imports only from the layers it is allowed to.** There are no shortcuts.

These rules apply to every application and every shared package.

## Rule 1: execution is centralized

Each application has a single place where logic is executed: `runtime`. Everything that happens while the application is running starts there. No other file has loose logic.

`runtime` can be:

- **A file**, while the application is small.
- **A branch**, meaning a `runtime/` folder with several files, once it no longer fits well in one.

### What `runtime` does

- Reads the configuration and the environment.
- Creates the pieces and connects them.
- Opens connections, listens for requests and shows results.
- Starts and stops the application.

`runtime` decides when each piece runs and with what, but it contains no business rules. Nobody imports from `runtime`, except other files in the same branch.

### What everything else does

Outside `runtime`, importing a file has no effect. Its logic is inside the elements it exports and only runs when `runtime` sets it in motion.

| Allowed when the file loads | Only in `runtime` |
| --- | --- |
| Declaring types, functions and classes | Reading or writing files, network or databases |
| Declaring constants with fixed values | Reading the environment |
| Building a declaration from others, such as a schema composed of other schemas | Opening connections, listening for events or starting timers |
| | Creating instances that hold state |
| | Conditions, loops or loose calls outside a function |

An element that needs another one with effects or state receives it as a parameter. It does not create it or import it already created:

```
createOrder(dependencies) → use case ready to be called
```

## Rule 2: homogeneous files

A file contains a single kind of element. If it exports controllers, it only exports controllers. If it exports types, it only exports types.

- **Several elements per file:** allowed, as long as they are the same kind.
- **Splitting:** the elements of a kind can be spread over as many files and subfolders as needed.
- **Auxiliary elements:** the rule also applies to what is not exported. A helper function or a local type of another kind goes in its own file.
- **Index files:** they only re-export, and they are homogeneous too. There can be one per kind folder, never one that mixes kinds or layers.

### Kinds of element

Each kind belongs to one layer. Common kinds can appear in any of them.

| Kind | Layer | What it is |
| --- | --- | --- |
| `types` | Common | Shapes of data and functions, with no behavior |
| `constants` | Common | Fixed values |
| `errors` | Common | Failures the layer can produce |
| `mappers` | Common | Pure functions that convert data from one shape to another |
| `factories` | Common | Functions that create an object, with or without its own state |
| `rules` | Domain | Pure functions with the business rules |
| `ports` | Domain | Capabilities the business needs from the outside, described but not implemented |
| `use-cases` | Application | A complete operation of the system |
| `adapters` | Infrastructure | Implementations of the ports |
| `handlers` | Presentation | Receive a request and call a use case |
| `routers` | Presentation | Choose which handler serves each request |
| `controls` | Presentation | Turn what the user presses or moves into actions |
| `views` | Presentation | Shape the information the user sees |
| `encoding` | Contract | The format data travels in |
| `builders` | Contract | Functions that create schemas over that format |
| `schemas` | Contract | Shape and validation of the data exchanged |
| `actions` | Contract | An operation on offer: its input and its possible responses |
| `controllers` | Contract | Groups of actions |
| `app` | Contract | Brings the controllers and the format together into a complete contract |
| `runtime` | Runtime | Runs the application |

Each kind lives in a folder with its name. If there is only one element and it is not expected to grow, as with `app` or `runtime`, it can be a file with that name.

If an element does not fit any kind, first add the kind to this table and then write the file. Generic folders such as `utils`, `helpers` or `common` are not used.

## Rule 3: layers

| Layer | Responsibility | Can import from |
| --- | --- | --- |
| **Domain** | Business rules | Nothing |
| **Application** | Coordinates the domain to complete an operation | Domain |
| **Infrastructure** | Talks to the outside: storage, network, other services | Domain, Contract |
| **Presentation** | Entry point for people and other systems | Application, Contract |
| **Runtime** | Creates the pieces, connects them and runs them | Presentation, Application, Infrastructure, Domain |
| **Contract** | What two communicating applications agree on | Nothing |

```mermaid
flowchart TD
    runtime[Runtime] --> presentation[Presentation]
    runtime --> application[Application]
    runtime --> infrastructure[Infrastructure]
    runtime --> domain[Domain]
    presentation --> application
    presentation --> contract[Contract]
    application --> domain
    infrastructure --> domain
    infrastructure --> contract
```

Any import between layers that is not in the table is forbidden, including type-only imports.

### Consequences

- **Presentation does not see the domain.** Use cases define their own input and output types, and presentation uses those.
- **Application does not see infrastructure.** It uses domain ports, and `runtime` hands it the adapters that implement them.
- **The contract does not reach the business.** Presentation and infrastructure convert between the contract and the internal types. A contract change does not force a change in the domain or the application layer.
- **`runtime` is the only one that knows several layers at once.** In return, it makes no business decisions.

### Imports within a layer

They are allowed, without cycles and with one limit: a use case does not call another use case, a handler does not call another handler and an adapter does not call another adapter. The logic they share moves down to `rules` or `mappers`.

### Between applications

An application never imports from another one. What they share lives in a separate package, which can only contain:

- **The contract.** Each version has its own folder, and versions do not import each other.
- **Shared domain.** Rules and types that hold equally for every application. It counts as the domain layer: only the layers that can import the domain import it. An area with several kinds of its own, such as the scene, has its own folder.

A shared package has no `runtime`, because it does not run on its own.

## Folder structure

The path always states the layer and the kind: `layer/kind/topic`.

```
application/
└── source/
    ├── domain/
    │   ├── types/
    │   ├── rules/
    │   └── ports/
    ├── application/
    │   ├── types/
    │   └── use-cases/
    ├── infrastructure/
    │   ├── mappers/
    │   └── adapters/
    ├── presentation/
    │   ├── handlers/
    │   ├── routers/
    │   └── views/
    └── runtime               file or folder

shared package/
└── source/
    ├── domain/
    │   └── rules/
    ├── scene/
    │   ├── space/
    │   │   ├── types/
    │   │   └── rules/
    │   └── physical/
    │       ├── constants/
    │       ├── types/
    │       ├── rules/
    │       └── factories/
    └── contract/
        └── version/
            ├── encoding/
            ├── builders/
            ├── schemas/
            ├── actions/
            ├── controllers/
            └── app
```

Only the folders in use are created. When a kind folder grows, it is split by topic: `use-cases/orders/create`, `use-cases/orders/cancel`.

## The scene

The server decides everything about the map, and the client only draws it. What travels is a description that is already finished: what there is, where it is and which lamps light it. The client does not generate anything, does not use chance and does not know how the map was made.

| Part | What it does |
| --- | --- |
| `scene/space` | Points, directions and paths |
| `scene/physical` | The objects and materials of the client, and how what the server sends is built with them |

### Atoms

An **atom** is a name and its values: `["name", 0, { "at": [12, 0, 4, 1.57] }, 1.9, 3]`. It says what to build, which lights fall on it, where it goes and its measures. There are three tables of them, in `constants/atoms`:

| Table | What it has | How it is solid |
| --- | --- | --- |
| `OBJECTS` | Whole things, from a lamp to a stretch of pipe | Only through its hulls |
| `PARTS` | Stretches of the place itself: walls, floors, ceilings and stairs | By itself |
| `BACKDROPS` | What surrounds a place, such as the land, and the invisible fence where it ends | The land and the fence by themselves, and the rest through its hulls |

- **An atom is plain data** and is always built in the same way.
- **Objects have a few variants.** The server says which one, as the last value.
- **Everything irregular comes in the data:** the bumps of a rough wall, the height of the land, how much a material covers another one.

### Blocks

A **block** is a group of atoms with their lamps. A **backdrop** is what surrounds a place: the land, what is on it and its climate. Both have a key that depends on what they contain, so the same key is always the same thing.

- **Blocks are built in a worker,** so the game never stops while they are prepared. `rules/block` turns a block into meshes and into the triangles that the player can touch.
- **Light is worked out when building** and stored in the color of each point, so hundreds of lamps cost nothing while the game runs.
- **What is repeated far away is a set of copies** of a few models, in `SCENERY`, all drawn at once. The ones that can be reached are solid through their hulls, and the message says how many they are.

### Places

A player only receives the place where it is and what is right after it:

| Message | What it says |
| --- | --- |
| `prepare` | Blocks and backdrops to build, and the keys of everything that has to be kept. It shows nothing |
| `show` | What the place where the player is looks like, using those keys |

- **A place is shown when everything in it is built.** Until then the previous one stays, with its exits closed.
- **What comes next is prepared in advance,** so it is usually ready before the player arrives.
- **A place can have two sides,** the inside and the outside, which are never shown at once. It comes with some marks, and the nearest one to the player says which side it sees.
- **An exit that leads to something that is not there is closed** with an invisible wall.
- **The position of a player is not part of the scene.** It has its own messages. If the server moves the player to another place, it arrives when that place is shown.

### Things that move

What moves is not in a block. It is made of **graphics:** each one has an id, a shape, a color, a material, and may have another one above it. `Entities.change` says them the first time, and after that only what changes: for each graphic, the properties that are different, and the ids of what is gone. Whatever is not said is as usual, in `GRAPHIC`.

The client keeps those graphics and draws them, and decides nothing about them.

- **The one at the top says where it will be,** in `motion`: points with a moment each, and the velocity at which it arrives and leaves. In each frame the client looks at the clock of the server and puts it where it has to be, in the curve between two points, with an animation of Babylon. New points are added to the ones it already has. Without any, it is not drawn.
- **`bends` says how it changes its shape,** and when: along which axis, how much, and which point stays. With `isOwn` that axis turns with the thing. What is `soft` also gets longer the way it goes.
- **One that is below can turn by itself** around one axis, in `turning`, with its own points in time. It carries the ones below it.
- **`voices` and `hum` say what it sounds like,** and when. See [Sound](#sound).
- **They are not solid.**

A graphic is made of a shape and a material. `rules/forms` turns shapes into triangles: boxes with cut edges, turned pieces, flat plates. All have flat faces. It can be `rough`: its corners move a little, always in the same way for the same one, and it never opens. `FINISHES` has the materials, such as wood, metal or leather. Each one is a pattern that the graphics card draws once, so there are no images to download. The ones that do not turn by themselves are joined to the one above, and there is one mesh for each material.

### Sound

A sound never travels: only which one it is and how to play it. `voices` are the ones that begin at a moment, and `hum` the ones that go on, with keys like those of the motion. The client decides nothing about them: it prepares each one for its moment, and plays it from the place of its graphic. The only thing that is its own is from which side it is heard, because that depends on where one looks.

**What the place does to a sound also comes as numbers.** `Sound.hear` brings the echo of where one is, and for each part of the space how loud and how dull it is heard from there, and from which corner. Each area comes only once, and after that only its number. The synthesizer makes the echo out of those numbers, so it is not a recording either.

They are in `packages/synth`, with their files and [their credits](../packages/synth/CREDITS.md). What rolls or rubs has no recording: it is made of the sounds of the two that touch. Nothing sounds until something is pressed, because browsers do not allow it before.

### Buttons

The client is a remote control. It has a few buttons, `a`, `b`, `x` and `y`, and it does not know what they do.

- **A button is always sent,** with the moment that was on the screen.
- **The server may have said before what will be seen** if a button is pressed. It is a change of graphics like any other, with its moments counted from the press, and the client keeps it without showing it.
- **Some of them are held.** What was said before says for how long, and between which two paces its things go along the look depending on that time. The reticle opens while it is held.
- **If there is one, it is shown at once, as a layer.** What the server has said is kept below, untouched. `domain/factories/shown-scene` has both, and the view only draws the result.
- **What the scene says always wins.** If something else moves what a layer shows, the layer lets go of it at once.
- **The layer goes away when the server settles it,** in the same message that brings what really happened, or by itself after a second. If both are not in the same place, the thing goes from one to the other in 150 ms.

**The clock of the server is heard often.** Each position that is sent brings back its time, and the client keeps the one that arrived the fastest.

### Catalogs

What can be named by number is in a catalog, made with `createCatalog`. **Nobody chooses the number:** it is calculated from the place of each entry, its folder and its name, so it is always the same and can be sent and stored. Two entries with the same number are an error when the application starts.

### Daylight

A block can have a `sun`: where its light goes, its color, and the windows it comes through. The light of a room is worked out in advance, but this one is real, because what moves crosses it.

- **The windows are a picture that the sun projects,** with their bars and the shade of the leaves outside. That is why the shape on the floor is always the one of the window.
- **The room is drawn again on top of itself,** only with that light, and it is added to what was there.
- **Objects cast shadows, and walls do not.** Neither do windows.
- **The haze looks at the same picture** in some points along each line of sight.
- **While it is seen, the lights of the game change** to match the room, and they return when it is not.

### Light of what moves

What moves is drawn with the same formula as the walls, so it belongs to the place where it is:

- **Each block brings its lights,** `source`, and `createSpotLights` works out how much of them arrives to a spot from its six sides. It is done once, the first time that something passes, and it is kept.
- **It goes softly from one spot to the next,** and only a few new spots are worked out in each frame.
- **The sun of a window is a shape,** worked out in each pixel from the measures of its panes. It is the same for a wall and for a body that crosses it.
- **The sun that enters comes back,** in `rules/bounce`: a lamp where each window lands, and more base light for the room.
- In the maps that have no baked light, things keep their own materials.

### Adding an object

1. Write its function in `rules/decor`: it receives where it goes and its measures, and returns surfaces.
2. Add it to `OBJECTS`.

Textures are in `TEXTURES`, and the light, the haze and the sky of each climate in `SUNS`, `HAZE` and `SKIES`.

## The player

Each client moves a capsule in first person. Its movement is worked out in that client, and the server has the last word on where it is.

- **The rules of its movement are pure functions of the domain.** They receive the capsule, what the user wants to do and the surfaces nearby, and return the new capsule.
- **What it can touch comes through a port.** It finds the triangles near the capsule in the blocks that are being shown.
- **It walks, runs, jumps, falls, slides along walls and climbs slopes and obstacles up to half a meter high.** Anything higher or steeper has to be jumped or avoided. Stairs are drawn with steps but walked as a slope.
- **The server says where it appears.** The client waits until it is placed, and also while there is no map. If it ever falls out of the map, it stops and the server puts it back at the start.

### Ghosts

Each player sees the others as ghosts: a translucent capsule that shows where they are and where they look.

1. The client sends its position and the direction of its gaze several times per second, even if it does not move.
2. The server passes it on, with the id of that player, to those who have loaded the place where it is.
3. The other clients move the ghost with that id towards its new place, smoothly.

If a message has not been answered yet, the next one is skipped, because only the last position matters. When a player leaves, or goes somewhere that another one has not loaded, the server tells it to remove its ghost.

Ghosts are not solid, and the ones that are too close are not drawn so that they do not block the view.

### Chat

The chat works like the ghosts, with a text instead of a position: the client sends it and the server passes it on to everyone, with the id of who wrote it. Whoever joins later does not see the previous ones.

The start of the id is shown both over each ghost and next to each message, so it is clear who is speaking. Each ghost also carries the last four messages of its player over its head.

### What is solid

Floors, walls, ceilings, barriers and the land around a place are solid. The land can only be touched from the side that shows it. Decoration is not, unless it is big enough to be an obstacle. In that case it has a simple hidden shape of the same size, which is the only thing the player touches.

## Connection

The client connects to `/scene` on the address it was loaded from. While developing it uses `ws://localhost:3000`, and `VITE_SERVER_URL` changes the whole address for another one, `/scene` included.

**The client does not give up.** If the connection is lost, or the server does not answer when it joins, it opens another one.

## Example: creating an order

| File | Contents |
| --- | --- |
| `domain/types/order` | The `Order` type |
| `domain/rules/order` | `calculateTotal`, `canBeCreated` |
| `domain/ports/orders` | The `OrderStore` port |
| `application/types/create-order` | The input and output types |
| `application/use-cases/create-order` | A function that receives the store and returns the use case |
| `infrastructure/adapters/orders` | A function that receives a connection and returns an `OrderStore` |
| `presentation/handlers/create-order` | A function that receives the use case and returns the handler |
| `runtime` | Reads the configuration, opens the connection, creates the adapter, the use case and the handler, and starts serving requests |

When a request arrives, it follows this path:

1. The handler receives the request and converts it to the use case input.
2. The use case applies the domain rules and saves the order through the port.
3. The adapter writes it to storage.
4. The handler converts the use case output to the contract response.

## Scope

The rules cover everything in the source folders. Tests and tool configuration files are left out, and source code cannot import them.

## Review checklist

- [ ] Only `runtime` executes anything when it loads.
- [ ] Everything in the file is the same kind.
- [ ] The kind matches the folder it is in.
- [ ] Every import between layers is in the table.
- [ ] Dependencies with effects or state arrive as parameters.
