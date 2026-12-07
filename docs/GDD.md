# Game Design Document

Working title: **Never surpass Elsor**. The title lives in `src/domain/gameInfo.ts` and in the first line of the README; a test keeps them equal.

Status: Phase 0 draft for review. Values marked _(tuning)_ are starting points that Phase 1 playtests will adjust. Items marked _(open)_ are product decisions waiting for the owner.

## 1. Vision

A classic side-scrolling platformer about climbing a corporate ladder one floor at a time. The player starts as the intern in the basement of a fictional office tower and is promoted floor by floor until they face the CEO on the rooftop. The tone is light office satire: recognizable situations from working life, never mean spirited, never about real people or companies.

### 1.1 Pillars

1. **The jump feels great.** Responsive, forgiving and expressive control is the first priority. If something makes the jump worse, it does not ship.
2. **Every floor is a place.** Each world has its own palette, music, enemies, mechanic and boss, and reads as a believable office floor.
3. **Learn by playing.** Every mechanic is introduced safely, developed, then combined. No tutorials with walls of text.
4. **Depth without 3D gameplay.** Collisions are strictly 2D; parallax, light and volumetric animation make the world feel deep.
5. **Fair challenge, readable danger.** Every threat telegraphs before it hurts, and danger never relies on color alone.

### 1.2 Audience and platform

Players of classic platformers aged 10 and up, plus anyone who has worked in an office. Runs in desktop browsers at 60 fps on a mid-range laptop, with keyboard or gamepad. Touch controls are planned in the input abstraction but are not a launch target.

## 2. Setting and story

The tower belongs to a fictional company, working name **Ladderline Holdings** _(open)_. The player character, working name **Pip** _(open)_, joins as an intern on the lowest floor. Each world is one floor and one department. Beating a floor's boss earns a promotion and the elevator key to the next floor.

| World | Floor                          | Player rank | Boss            |
| ----- | ------------------------------ | ----------- | --------------- |
| 1     | Basement: archive and mailroom | Intern      | Team Lead       |
| 2     | Open space                     | Junior      | Project Manager |
| 3     | Server room and IT             | Senior      | CTO             |
| 4     | Sales floor and meeting rooms  | Manager     | Sales Director  |
| 5     | Executive floor and rooftop    | Director    | CEO             |

Story is told without text walls: a short wordless elevator scene between worlds, the rank badge on the HUD, and the building map that fills in as floors are cleared. The ending shows the player reaching the top and using that position to make the tower a better place to work _(open: final ending beat)_.

## 3. Core loop

1. Pick the next level on the **building map**, a side cutaway of the tower.
2. Run, jump and stomp through the level, collecting sticky notes and finding secrets.
3. Reach the **elevator** at the end before the workday clock runs out.
4. Every fourth level, beat the floor's boss to be promoted and unlock the next world.

### 3.1 Lives, checkpoints and time

- The player starts with **3 lives** _(tuning)_. Losing all lives shows game over and returns to the building map at the start of the current world.
- Each level has one **checkpoint**, a badge reader at about the halfway point. Touching it makes it light up and saves the respawn point for the rest of the attempt.
- Each level has a **workday clock** shown as office time from 9:00 to 17:00. It runs at 1 in-game minute per 0.6 real seconds, so a full day lasts 288 seconds _(tuning)_. At 16:00 the music speeds up; at 17:00 the player loses a life.

### 3.2 Scoring

| Event                                                | Points                                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Sticky note                                          | 100                                                                                                             |
| Stomp                                                | 200, doubling for each consecutive stomp without touching the ground, up to 3200; further stomps give a day off |
| Stapler hit                                          | 200                                                                                                             |
| Stock option (rare, usually in secrets)              | 1000                                                                                                            |
| Power-up collected while already at that state       | 1000                                                                                                            |
| Remaining time at the elevator                       | 50 per in-game minute                                                                                           |
| Elevator height bonus (higher grab point at the end) | 100 to 2000                                                                                                     |

Every **100 sticky notes** award a day off (extra life).

## 4. Player

### 4.1 Controls

Actions, not keys. The input layer maps devices to these actions, and every binding is remappable.

| Action                                     | Default keyboard | Default gamepad   |
| ------------------------------------------ | ---------------- | ----------------- |
| `moveLeft`, `moveRight`                    | Arrow keys, A, D | Left stick, D-pad |
| `jump`                                     | Space, Z, W      | South button      |
| `run` (hold) and `attack` (press, stapler) | Shift, X         | West button       |
| `down` (crouch, enter vents and lifts)     | Down arrow, S    | D-pad down        |
| `up` (enter doors)                         | Up arrow         | D-pad up          |
| `pause`                                    | Esc, P           | Start             |

### 4.2 Movement and feel

All values live in one tuning file (Phase 1) and are documented there with their rationale. Required mechanics:

- Acceleration and deceleration on ground and in air, with separate friction values; skidding when reversing at speed.
- Walk and run speeds; running is held.
- **Variable jump height**: releasing jump early cuts upward velocity.
- **Asymmetric gravity**: lighter while rising with jump held, heavier when falling, with a terminal velocity.
- **Coyote time**: a short grace window to jump after leaving a ledge.
- **Jump buffer**: a jump pressed just before landing still fires on landing.
- **Stomp bounce**: stomping an enemy bounces the player; holding jump bounces higher.
- Corner correction: a jump that clips a ceiling corner by a few pixels is nudged around it.

### 4.3 Power states

The player has three cumulative states. Taking damage drops one state; damage in the base state costs a life.

| State                | How to get it | Size         | Ability                                                     |
| -------------------- | ------------- | ------------ | ----------------------------------------------------------- |
| Intern               | Default       | 1 tile tall  | Can stomp; cannot break filing cabinets                     |
| Caffeinated          | Coffee cup    | 2 tiles tall | Breaks loose filing cabinet drawers from below              |
| Armed with a stapler | Stapler       | 2 tiles tall | Fires bouncing staples with `attack`, two on screen at most |

**Promotion Day** is a temporary invincibility item: about 10 seconds _(tuning)_ of contact damage immunity and faster movement, shown with a golden glow and a distinct music layer. It never relies on color alone: the player also gets a sparkle trail and the HUD shows a countdown.

## 5. Items and level objects

| Genre concept    | In this game                          | Notes                                                       |
| ---------------- | ------------------------------------- | ----------------------------------------------------------- |
| Coin             | **Sticky note**                       | Several colors, one silhouette                              |
| Rare collectible | **Stock option**                      | Certificate shaped, mostly in secrets                       |
| Prize block      | **Vending machine**                   | Hit from below; drops sticky notes or a power-up            |
| Breakable block  | **Filing cabinet drawer**             | Caffeinated or stapler state breaks it                      |
| Multi coin block | **Coffee machine**                    | Several hits give sticky notes while it keeps brewing       |
| Grow power-up    | **Coffee cup**                        |                                                             |
| Attack power-up  | **Stapler**                           |                                                             |
| Invincibility    | **Promotion Day**                     |                                                             |
| Extra life       | **Day off**                           | Calendar page                                               |
| Pipe or warp     | **Air vent** and **freight elevator** | Vents lead to secret rooms; freight elevators skip sections |
| Checkpoint       | **Badge reader**                      |                                                             |
| Level goal       | **Elevator**                          | Grab height sets the bonus                                  |

## 6. Enemies

Enemies are coworkers, drawn as caricatures of office behaviors, never of real people. Each one is a state machine defined in data (type plus parameters). Every world adds three or four types and keeps earlier ones.

| Enemy                    | World | Behavior                                                                              | How to beat                                                             |
| ------------------------ | ----- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Interrupter**          | 1     | Patrols, turns at walls and ledges                                                    | Stomp, staple                                                           |
| **Mail cart runner**     | 1     | Waits, then charges in a straight line when the player is on its row                  | Stomp the cart driver; the cart keeps rolling and can hit other enemies |
| **Jammed printer**       | 1     | Stationary, spits paper sheets in arcs on a fixed rhythm                              | Staple only; stomping is unsafe while it prints                         |
| **Box hauler**           | 1     | Walks carrying a box that blocks stomps from the front; drops it when startled        | Stomp from behind or after the drop                                     |
| **Chair roller**         | 2     | Rides a rolling office chair; after a stomp the empty chair becomes a moving platform | Stomp                                                                   |
| **Headphones coder**     | 2     | Patrols without reacting to anything; ignores ledges and falls off                    | Avoid or stomp                                                          |
| **Meeting inviter**      | 2     | Walks on ceilings and drops calendar invites that stick to the floor for a moment     | Staple                                                                  |
| **Watercooler pair**     | 2     | Two coworkers chatting; speech bubbles push the player back                           | Break them up with a stomp on either                                    |
| **Ticket thrower**       | 3     | From behind server racks, lobs support tickets in high arcs                           | Stomp or staple                                                         |
| **Overclocker**          | 3     | Leaves short-lived electric sparks where it walks                                     | Staple; stomp only when sparks are off                                  |
| **Rollback admin**       | 3     | Teleports back to where it was two seconds ago when hit once                          | Hit twice quickly                                                       |
| **Email slinger**        | 4     | Fires envelopes in straight lines on a visible wind-up                                | Stomp or staple                                                         |
| **Cold caller**          | 4     | Throws ringing phones that home slowly for a short time                               | Staple the phones or outrun them                                        |
| **Slide presenter**      | 4     | Projects a slow sweeping beam that pushes the player                                  | Stomp during slide change                                               |
| **Micromanager**         | 5     | Follows the player at a distance, mirroring height changes                            | Lure into hazards, staple                                               |
| **Gatekeeper assistant** | 5     | Holds a clipboard shield to the front                                                 | Stomp or hit from behind                                                |
| **Consultant**           | 5     | Copies the player's last jump half a second later                                     | Stomp when it lands                                                     |

## 7. Bosses

Every boss has two or three readable phases with distinct patterns, a clear tell before each attack, and a clear vulnerable window. Three hits per phase _(tuning)_. No boss is simply a large enemy with more health.

### 7.1 World 1: Team Lead (mailroom)

1. **Daily stand-up.** Dashes across the room after a visible wind-up and stops dazed when hitting a wall; vulnerable while dazed.
2. **Delegation.** Stays on a raised desk throwing task folders in arcs and calling Interrupters through side doors; a crank lowers the desk when the player stomps two switches.
3. **Crunch time.** Faster dashes ending in a ground pound that shakes boxes loose from the ceiling; their shadows show where they fall.

### 7.2 World 2: Project Manager (open space)

1. **Gantt chart.** Long timeline bars slide across the arena as hazards with gaps; the boss rides one and is vulnerable when it reaches the near edge.
2. **Milestones.** Plants milestone flags that become temporary platforms and then explode as hazards.
3. **Scope creep.** The arena shrinks as walls of sticky notes slide inwards; the patterns of phases 1 and 2 alternate.

### 7.3 World 3: CTO (server room)

1. **Power cycle.** Lights go out in a steady rhythm; the CTO moves between racks in the dark and only the LEDs show where.
2. **Hotfix.** Electrifies floor segments in a visible sequence while hurling spark projectiles.
3. **Full deploy.** Both patterns combine while the floor raises and lowers with server lifts.

### 7.4 World 4: Sales Director (sales floor)

1. **The chase.** Forced scrolling across the sales floor while the director retreats and throws contracts.
2. **The pitch.** In a meeting room, a projector beam sweeps the room; slide changes are the safe windows.
3. **Closing the deal.** Charges between pillars; stapler hits or stomps after a charge.

### 7.5 World 5: CEO (boardroom and rooftop)

1. **Quarterly review.** In the boardroom, the CEO replays short versions of earlier bosses' best patterns.
2. **Helipad climb.** The fight moves up the rooftop structure with vertical platforming while the CEO attacks from above.
3. **Golden parachute.** A final chase across the rooftop as the CEO tries to escape.

## 8. Worlds and levels

5 worlds × 4 levels = 20 levels. Levels 1 to 3 of each world are normal levels; level 4 is the boss. Every level introduces at most one new mechanic and has at least one secret and one alternative route.

| Level | Teaches or develops                                  | New element                            |
| ----- | ---------------------------------------------------- | -------------------------------------- |
| 1-1   | Run, jump, stomp, vending machines                   | Basic movement, Interrupter, coffee    |
| 1-2   | Filing cabinets, vents to secret rooms               | Mail cart runner, vents                |
| 1-3   | Combines with tight jumps and printers               | Jammed printer, box hauler, stapler    |
| 1-4   | Boss: Team Lead                                      |                                        |
| 2-1   | Rolling chairs as moving platforms in a safe setting | Moving platforms, chair roller         |
| 2-2   | Conveyor carpets and moving carts                    | Conveyors, headphones coder            |
| 2-3   | Combines platforms and conveyors                     | Meeting inviter, watercooler pair      |
| 2-4   | Boss: Project Manager                                |                                        |
| 3-1   | Electric hazards with clear rhythms                  | Electric floors, ticket thrower        |
| 3-2   | Dark zones lit by the player's phone and LEDs        | Darkness, overclocker                  |
| 3-3   | Disappearing platforms, combined with darkness       | Disappearing platforms, rollback admin |
| 3-4   | Boss: CTO                                            |                                        |
| 4-1   | Forced scrolling deadline with generous space        | Forced scroll, email slinger           |
| 4-2   | Shooting enemies in tighter corridors                | Cold caller                            |
| 4-3   | Forced scroll plus projectiles                       | Slide presenter                        |
| 4-4   | Boss: Sales Director                                 |                                        |
| 5-1   | Vertical climb up the atrium                         | Verticality, gatekeeper assistant      |
| 5-2   | Mix of worlds 1 to 3 mechanics                       | Micromanager                           |
| 5-3   | Mix of worlds 2 to 4 mechanics up to the rooftop     | Consultant                             |
| 5-4   | Final boss: CEO                                      |                                        |

Each level has a sheet in `docs/levels/` with its intention, pacing and secrets. Levels are hand designed; there is no random procedural generation.

## 9. Difficulty curve

- **Introduce, develop, combine.** A mechanic first appears where failure is cheap, then gets harder on its own, then mixes with earlier ones.
- **Readable danger.** Every attack has a tell of at least 0.4 seconds _(tuning)_, an audio cue and a shape cue.
- **Recoverable mistakes.** Most pits have a visible way out at the start of each world; World 5 removes most safety nets.
- **Optional mastery.** Secrets, stock options and fast routes reward skill without gating progress.

## 10. Screens and flow

React owns everything outside the game loop. Phaser owns the level, including its HUD.

| Screen             | Owner  | Contents                                                                         |
| ------------------ | ------ | -------------------------------------------------------------------------------- |
| Main menu          | React  | New game, continue, settings, credits, language                                  |
| Building map       | React  | Tower cutaway, cleared floors, current rank, level select within unlocked floors |
| Level              | Phaser | Gameplay and HUD: lives, sticky notes, score, clock, rank badge                  |
| Pause              | React  | Resume, restart level, settings, quit to map                                     |
| Settings           | React  | Volume, language, control remapping, reduce shake, reduce flashes                |
| Game over          | React  | Score, retry world, quit to menu                                                 |
| Credits and ending | React  | Contributors and licenses                                                        |

## 11. Audio direction

All music and sound effects are synthesized in code with Web Audio. One theme per world, plus a theme for each boss fight, the building map and the main menu. Music layers add intensity near the end of the clock and during Promotion Day. Every gameplay event that matters has a sound cue, and every sound cue has a visual counterpart.

## 12. Accessibility

- Remappable keyboard and gamepad controls.
- Options to reduce screen shake and flashes; both default off and are honored by every effect.
- Danger, collectibles and switches use distinct shapes, patterns and motion, never color alone.
- UI text meets a 4.5:1 contrast ratio.
- Full English and Spanish text, with all strings in locale files.

## 13. Roadmap

| Phase  | Delivery                                                                                                                          | Acceptance                                                                  |
| ------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 0      | Repo, tooling, CI, GDD, architecture, art bible, deployed empty scene                                                             | CI green, page published, documents reviewable                              |
| 1      | Level 1-1 at final quality: polished control, 2 enemies, blocks, coffee, sticky notes, checkpoint, elevator, HUD, parallax, audio | 1-1 completable start to end; end-to-end test green; documented jump tuning |
| 2      | Levels 1-2 and 1-3, Team Lead boss, building map, menus, pause, game over, settings                                               | World 1 playable from menu to promotion                                     |
| 3 to 6 | One world per phase with its art, music, enemies, mechanic and boss                                                               | Level validator green, one sheet per level                                  |
| 7      | Credits, ending, difficulty balance, accessibility, performance, full gamepad support, README GIF                                 | Completable from 1-1 to the CEO; v1.0.0 released                            |

## 14. Save game

Accounts and persistent saves are out of scope until after 1.0. The game already keeps all progress in one serializable, versioned and validated `GameProgress` object behind a `SaveGameRepository` port with an in-memory implementation. See [ARCHITECTURE.md](ARCHITECTURE.md#save-games).

## 15. Intellectual property rules

The game borrows a genre and its mechanics, nothing else. No names, characters, sprites, music, sound effects, fonts or level layouts from any existing game or franchise, and no level is a copy or trace of an existing one. All characters and companies are fictional and never parody real, identifiable people or organizations. Docs describe the game as a classic side-scrolling platformer.

## 16. Open questions for the owner

1. Company name and protagonist name: keep **Ladderline Holdings** and **Pip**, or choose others?
2. Should the protagonist be selectable between two or more designs, or a single character?
3. Ending beat after defeating the CEO.
4. Workday clock as office time (9:00 to 17:00) or a plain countdown.
