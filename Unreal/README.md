# FinishLine Simulator • Unreal workshop

**First win** — drive the template car, brake to a stop and repeat after reopening the project. Next, take the left turn in Pembroke, pull into the loading bay and park near the client.

This branch contains setup tools, a practice map generator and lessons. The editor creates the actual project from the Vehicle template installed on your PC. There is no packaged Unreal build here yet. Keep the existing browser checkout, browser profile and save data intact.

[Migration plan and repository audit](ROADMAP.md) · [Development briefs](DEPARTMENTS.md) · [Map data](Data/PembrokeWays.json)

## 1. Prepare a separate workspace

Your earlier CMD sessions show you can run commands, check versions and launch a local game. The first Git skill is knowing which copy you're in before making a change. Use a new folder for Unreal so the browser launcher can stay on its current branch.

In Windows **Command Prompt**, run once.

```bat
cd /d "%USERPROFILE%" && git clone --single-branch --branch unreal-development https://github.com/jokollox-line/anyroad.git FinishLine-UE5 && cd /d "%USERPROFILE%\FinishLine-UE5" && git lfs install --local && py -3 Unreal\Tools\check_setup.py
```

Sign in via Git's browser prompt if needed. If the folder already exists, inspect it with the commands below. Never remove an existing folder to resolve a clone error. If Git LFS is missing, install [Git LFS](https://git-lfs.com/) and run `git lfs install --local` inside the new clone. If Windows recognises only `python`, substitute it for `py -3`.

```bat
cd /d "%USERPROFILE%\FinishLine-UE5" && git status -sb && git remote -v && py -3 Unreal\Tools\check_setup.py
```

Expect `## unreal-development...origin/unreal-development`. The checker reads local information only. It reports CPU, RAM and GPU names on Windows when available. It returns 1 for pending checks including a missing project, which is expected before lesson 3. It detects binaries, not their compatibility. A missing compiler won't block the Blueprint exercise.

## 2. Install and confirm the tools

1. If your Unreal download is already running, let it finish. In Epic Games Launcher → Unreal Engine → Library, record the installed **stable UE5 version**. In the engine tile's Options include templates and feature packs. Launch the editor once. Check [Epic's installation guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/install-unreal-engine) and [hardware recommendations](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) against your PC before increasing quality settings.
2. Use Visual Studio Installer → Modify. Follow [Epic's Visual Studio matrix](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-visual-studio-development-environment-for-cplusplus-projects-in-unreal-engine) for the installed UE release. Use the supported Visual Studio 2022 toolchain where applicable. Select **Game development with C++**, the required MSVC x64/x86 build tools, Windows SDK and Visual Studio Tools for Unreal Engine. An SDK or compiler version mismatch can prevent compilation even if the checker finds MSVC.
3. Reopen CMD and rerun the checker. For a custom engine location, add `--ue "D:\Epic Games\UE_5.x"` after the script name, replacing the sample path with the folder containing Engine. Record the version and drive space. Keep the project on that engine version until a separate upgrade is tested.

## 3. First independent drive

1. In the Unreal project browser choose **Games → Vehicle**. Use **None** for the basic variant if offered, **Blueprint**, Desktop, and a modest quality preset. Select the location by browsing to the new clone's `Unreal` directory. Enter **FinishLineSimulator** as the project name. The expected path is `Unreal/FinishLineSimulator/FinishLineSimulator.uproject`.
2. In the level viewport, hold right mouse and use WASD to move the editor camera. Select a ramp in the Outliner and press **F** to frame it. **W**, **E**, **R** select move, rotate and scale when the mouse button is released. Undo a test change with Ctrl+Z.
3. Press **Play**, click the viewport, drive with WASD, turn in both directions and brake. Escape ends Play. Restart twice. A moving editor camera in Simulate mode does not count as a drive. If controls fail, check Play mode, viewport focus, the template's GameMode, PlayerStart and vehicle possession in that order.
4. Save, close and reopen. Repeat the drive. Record the version, graphics preset and any Output Log errors. Only change one setting per attempt. [Epic's Vehicle template guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/vehicle-template-in-unreal-engine)

## 4. Import one FinishLine prop

In the Content Browser create `Content/FinishLine/Props`. Click **Import** and choose the existing [streetlight](../malta-highway/assets/models/street/streetlight_01.glb). Use the [glTF importer](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-gltf-files-into-unreal-engine). Preserve the relative placement of all four mesh parts. If the importer splits them at the origin, use Import Into Level with the hierarchy preserved, or combine meshes with node transforms applied.

Inspect the streetlight beside a default one-metre cube. The assembled height should be about **356 cm**. Check the upright direction, ground contact, pivot and materials. Check simple collision in the Static Mesh Editor. Add a simple box around the pole if needed. Avoid a collision box extending over the roadway. Save the imported assets and place an instance beside the practice garage after lesson 5. Reopen the map to verify it survived. Leave the source GLB unchanged.

## 5. Build the Pembroke driving exercise

1. In Edit → Plugins enable **Python Editor Script Plugin** and **Editor Scripting Utilities** if available. Restart. This is [editor scripting](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python). The game needs no Python runtime to use placed blocks.
2. Open the basic Vehicle level (often `Lvl_VehicleBasic`). Use **Save Current Level As** to make a separate copy at **Content/FinishLine/Maps/L_PembrokeLab**. Confirm that copy is active and save it before scripting. Stop Play. The level must have exactly one PlayerStart. If the template differs, inspect its spawn logic first. Avoid changing the stock map.
3. In **File → Execute Python Script** run [build_pembroke.py](Tools/build_pembroke.py) from your clone. It creates 21 blocks on a platform 80 m above the original track and moves the existing PlayerStart in the copy. It checks the map name and rejects duplicates. It never saves the level. If a step fails, close the copy without saving and reopen the saved duplicate. Do not keep running the script on a partial build.
4. Select `FLS_Lab_Floor` in the Outliner and press F. Check for template obstacles above the track. Use Play from **Default Player Start**. If the car remains on the original track, check for a vehicle set to Auto Possess Player 0 or a custom spawn script. Confirm the vehicle starts on the platform before saving.
5. The open garage is on your left. Drive south for about 93 m on **Triq Ferdinand Grech**. At the T-junction turn left onto **Triq Giorgio Mitrovich**, staying left. Stop in the first opening between the posts about 59 m along the road. Drive a further 119 m to the second opening and stop. Return and reverse into the garage. Stay within the kerbs. The platform has open edges.
6. Verify all four wheels stay planted, the left turn clears the kerb, and neither bay blocks a door. These are geometric placeholders. Payment, missions, a rigged van and terrain come later. Save the copy only if the exercise works.

Road centreline data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The businesses, buildings, widths, height and bays are invented for driving practice.

## 6. Learn the first two programming concepts

**Blueprint event** — create an Actor Blueprint named `BP_BayTest` under `Content/FinishLine/Jobs`. Add a Box Collision component. Enable Generate Overlap Events and use an overlap preset. In its event graph connect **On Component Begin Overlap → Branch → Print String**. Compare Other Actor with Get Player Pawn for the condition. Print “Depot reached” on True. Place the box across the first bay. Check the vehicle also generates overlaps. Drive through twice. Expect a message once per entry, never while idling or passing on the street. This separates arrival detection from payment.

**C++ class** — once the Blueprint project is backed up and the compiler is ready, use Tools → New C++ Class → Actor → `RouteProbe`. In the generated .cpp add the following line inside `BeginPlay()` after `Super::BeginPlay();`.

```cpp
UE_LOG(LogTemp, Display, TEXT("Route probe active on %s"), *GetName());
```

Save files, close the editor, select **Development Editor** and **Win64** in Visual Studio and build the project. Fix the first compiler error before later messages. Reopen, place one RouteProbe, press Play and find its name once in the Output Log. Place a second and predict the result. A class defines the behaviour, each placed actor is a separate instance.

## 7. Verify and checkpoint

From the clone root run the offline suite. It checks data, geometry and simulated editor calls. A real drive is a separate test.

```bat
py -3 -m unittest discover -s Unreal\Tests -v
git status -sb
git lfs status
```

Review the project files before staging. Keep Config, Content, Source if any and the .uproject. Exclude local caches, engine installations, personal settings and unrelated downloads. Verify asset sharing permissions and Git LFS capacity before pushing binaries. Make a separate feature branch for your first editor checkpoint.

```bat
git switch -c carlos/pembroke-drive
git add Unreal/FinishLineSimulator
git diff --cached --stat
git lfs ls-files
```

If the list looks correct, commit with `git commit -m "Drive the Pembroke practice route in the Vehicle template"`. When ready, push with `git push -u origin carlos/pembroke-drive` and target **unreal-development** in the pull request. Include engine version, observed behaviour, reproduction steps and a short recording. Never commit your browser profile or saves.
