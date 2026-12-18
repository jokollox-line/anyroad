# FinishLine Simulator • Development briefs

Use a row to start a focused conversation or issue. Keep decisions, ownership, test results and dependencies in the repository so the next conversation can resume from evidence. Start with **00, 01 and 02**. The others are a backlog.

**Opening prompt**

> Work on FinishLine Simulator in jokollox-line/anyroad, based on unreal-development. Use the department row below. Read Unreal/ROADMAP.md, check the current branch and identify any missing dependency. Pick one unchecked task, state the expected player behaviour, implement the smallest testable change and teach me how to verify it. Report evidence, limitations and the next dependency. Preserve browser files and saves. Never mark an editor test complete from static analysis alone.

| ID and scope | Checklist for the first task | Needs | Acceptance test |
| --- | --- | --- | --- |
| 00 • Direction and integration | ☐ Pick one milestone ☐ record owner and build ID | Browser baseline | Another developer can reproduce the stated result |
| 01 • Unreal foundations | ☐ Confirm tools ☐ create Vehicle project ☐ compile one Actor | 00 | Reopen, drive and find one log line per actor |
| 02 • Vehicle physics | ☐ Measure braking ☐ tune steering and suspension | 01 | Three straight stops, stable idle and controlled reverse |
| 03 • Malta geography and roads | ☐ Check projection ☐ drive the junction both ways | 01 | Reproduce the left turn and both bay arrivals |
| 04 • Buildings and 3D assets | ☐ Import streetlight ☐ measure door and garage | 01, 03 | Correct size and no invisible collision in the lane |
| 05 • Traffic and pedestrians | ☐ Mark priority ☐ test walking and yielding | 02, 03 | Observe ten junction passes without overlap |
| 06 • Player and interaction | ☐ Enter and exit van ☐ walk to the door | 02, 04 | Blocked exit handled without clipping |
| 07 • Jobs and economy | ☐ Purchase materials ☐ settle one delivery | 06 | Cash reconciles and reward cannot repeat |
| 08 • Weather, lighting and audio | ☐ Compare dry and rainy dusk ☐ test headlights | 02, 03 | Wet stopping distance and visibility change predictably |
| 09 • UI, GPS and cockpit | ☐ Check map scale ☐ test free look and mirror | 02, 03 | One red vehicle marker, stable cockpit, interior mirror only |
| 10 • Optimisation, testing and distribution | ☐ Capture frame times ☐ package a Windows test | 01 | Clean-machine launch and repeatable measurements |
| 11 • Garage and customisation | ☐ Preview paint and rims ☐ buy or cancel | 02, 07 | Cancelling leaves appearance and balance unchanged |
| 12 • Homes and properties | ☐ Assign separate addresses ☐ test the garage | 03, 04, 06 | Mr. Genius can park at home without trapping the player |
| 13 • Characters and story | ☐ Define three leads ☐ unlock one side character | 06, 14 | New profile starts locked, story progress unlocks only its own character |
| 14 • Profiles and persistence | ☐ Save independently ☐ corrupt a disposable autosave | 01, 07 | Restore main save without crossing profiles or exceeding ten slots |
| 15 • Skills and progression | ☐ Define mechanic requirements ☐ cap repair benefit | 06, 07 | Missing tools block repair and valid repair respects damage bounds |
| 16 • Trades and inventory | ☐ Track quantities ☐ enforce load limits | 02, 07 | Excess cargo rejected without charging twice |
| 17 • Wildlife and events | ☐ Define one flock behaviour ☐ cap nearby sounds | 03, 08 | Birds take off and settle without continuous audio spam |
| 18 • Transport and infrastructure | ☐ Add one bus stop ☐ verify route and clearance | 03, 05 | Bus stops and rejoins traffic without blocking a driveway |
| 19 • Release and marketing | ☐ Record source permissions ☐ capture verified footage | 00, 10 | Every public claim matches a tested build and cleared asset |
