/**
 * menus.js
 * -----------------------------------------------------------------------------
 * Menús de ejemplo construidos con el framework. Sirven como demostración de
 * cómo crear UIs personalizadas y, a la vez, son utilidades reales en el juego.
 *
 * Punto de entrada: openMainMenu(player)
 * -----------------------------------------------------------------------------
 */

import { world } from "@minecraft/server";
import { ActionMenu, Modal, confirm } from "./framework.js";

/** Devuelve la dimensión "overworld" de forma segura. */
function overworld() {
  return world.getDimension("minecraft:overworld");
}

/** Lanza un comando como el jugador, ignorando errores. */
function run(player, command) {
  try {
    player.runCommand(command);
  } catch (e) {
    // Ignorar: el jugador puede no tener permisos o el comando puede fallar.
  }
}

/* -------------------------------------------------------------------------- */
/* Menú principal                                                             */
/* -------------------------------------------------------------------------- */

export async function openMainMenu(player) {
  await new ActionMenu("§l§bMenú de UI Personalizada")
    .body(`§7¡Bienvenido, §f${player.name}§7!\n§7Elige una opción:`)
    .button("§9Acciones de Jugador", "textures/items/diamond", openPlayerMenu)
    .button("§6Ajustes del Mundo", "textures/items/clock_item", openWorldMenu)
    .button("§dTeletransporte", "textures/items/ender_pearl", openTeleportMenu)
    .button("§aDar Objetos", "textures/items/apple_golden", openItemMenu)
    .button("§eFormulario Demo", "textures/items/book_writable", openDemoForm)
    .button("§7Acerca de", "textures/ui/infobulb", openAbout)
    .show(player);
}

/* -------------------------------------------------------------------------- */
/* Acciones de jugador                                                        */
/* -------------------------------------------------------------------------- */

async function openPlayerMenu(player) {
  await new ActionMenu("§l§9Acciones de Jugador")
    .body("§7Aplica efectos rápidos a tu personaje.")
    .button("§aCurarse por completo", "textures/items/apple_golden", (p) => {
      run(p, "effect @s instant_health 1 255 true");
      run(p, "effect @s saturation 1 255 true");
      p.sendMessage("§aHas sido curado y alimentado.");
    })
    .button("§bLimpiar efectos", "textures/items/potion_bottle_splash", (p) => {
      run(p, "effect @s clear");
      p.sendMessage("§bEfectos eliminados.");
    })
    .button("§eCambiar modo de juego", "textures/items/diamond_sword", openGamemodeMenu)
    .button("§7« Volver", "textures/ui/arrow_left", openMainMenu)
    .show(player);
}

async function openGamemodeMenu(player) {
  const data = await new Modal("§l§eModo de Juego")
    .dropdown("Selecciona un modo", ["Survival", "Creative", "Adventure", "Spectator"], 0)
    .show(player);
  if (!data) return openPlayerMenu(player);

  const modes = ["survival", "creative", "adventure", "spectator"];
  const mode = modes[data["Selecciona un modo"].index];
  run(player, `gamemode ${mode} @s`);
  player.sendMessage(`§eModo de juego: §f${mode}`);
}

/* -------------------------------------------------------------------------- */
/* Ajustes del mundo                                                          */
/* -------------------------------------------------------------------------- */

async function openWorldMenu(player) {
  await new ActionMenu("§l§6Ajustes del Mundo")
    .body("§7Controla el tiempo y el clima.")
    .button("§eDía", "textures/items/clock_item", (p) => {
      world.setTimeOfDay(1000);
      p.sendMessage("§eEs de día.");
    })
    .button("§9Noche", "textures/ui/icon_night", (p) => {
      world.setTimeOfDay(13000);
      p.sendMessage("§9Es de noche.");
    })
    .button("§bClima despejado", "textures/ui/sunny", (p) => {
      run(p, "weather clear");
      p.sendMessage("§bClima despejado.");
    })
    .button("§7Lluvia", "textures/ui/rainy", (p) => {
      run(p, "weather rain");
      p.sendMessage("§7Empieza a llover.");
    })
    .button("§cTormenta", "textures/ui/stormy", (p) => {
      run(p, "weather thunder");
      p.sendMessage("§cSe acerca una tormenta.");
    })
    .button("§7« Volver", "textures/ui/arrow_left", openMainMenu)
    .show(player);
}

/* -------------------------------------------------------------------------- */
/* Teletransporte                                                             */
/* -------------------------------------------------------------------------- */

async function openTeleportMenu(player) {
  await new ActionMenu("§l§dTeletransporte")
    .body("§7Viaja a un punto rápido o a coordenadas exactas.")
    .button("§aPunto de aparición", "textures/items/bed_red", (p) => {
      const spawn = p.getSpawnPoint();
      if (spawn) {
        p.teleport({ x: spawn.x, y: spawn.y, z: spawn.z }, { dimension: spawn.dimension });
        p.sendMessage("§aTeletransportado a tu punto de aparición.");
      } else {
        p.teleport({ x: 0, y: 100, z: 0 }, { dimension: overworld() });
        p.sendMessage("§7Sin punto de aparición. Teletransportado a 0,100,0.");
      }
    })
    .button("§eCoordenadas personalizadas", "textures/items/compass_item", openCustomTeleport)
    .button("§7« Volver", "textures/ui/arrow_left", openMainMenu)
    .show(player);
}

async function openCustomTeleport(player) {
  const loc = player.location;
  const data = await new Modal("§l§eTeletransporte por Coordenadas")
    .text("X", "Coordenada X", String(Math.round(loc.x)))
    .text("Y", "Coordenada Y", String(Math.round(loc.y)))
    .text("Z", "Coordenada Z", String(Math.round(loc.z)))
    .show(player);
  if (!data) return openTeleportMenu(player);

  const x = Number(data.X);
  const y = Number(data.Y);
  const z = Number(data.Z);
  if ([x, y, z].some((n) => Number.isNaN(n))) {
    player.sendMessage("§cCoordenadas inválidas. Usa solo números.");
    return;
  }
  player.teleport({ x, y, z });
  player.sendMessage(`§dTeletransportado a §f${x}, ${y}, ${z}§d.`);
}

/* -------------------------------------------------------------------------- */
/* Dar objetos                                                                */
/* -------------------------------------------------------------------------- */

async function openItemMenu(player) {
  const data = await new Modal("§l§aDar Objetos")
    .dropdown("Objeto", ["Diamante", "Hierro", "Manzana dorada", "Antorcha", "Pan"], 0)
    .slider("Cantidad", 1, 64, 1, 1)
    .show(player);
  if (!data) return openMainMenu(player);

  const ids = ["diamond", "iron_ingot", "golden_apple", "torch", "bread"];
  const id = ids[data.Objeto.index];
  const amount = data.Cantidad;
  run(player, `give @s ${id} ${amount}`);
  player.sendMessage(`§aRecibiste §f${amount}x ${data.Objeto.value}§a.`);
}

/* -------------------------------------------------------------------------- */
/* Formulario demo (muestra todos los tipos de campo)                         */
/* -------------------------------------------------------------------------- */

async function openDemoForm(player) {
  const data = await new Modal("§l§eFormulario de Ejemplo")
    .text("Nombre", "Escribe tu apodo...", player.name)
    .toggle("¿Activar partículas?", false)
    .slider("Nivel", 1, 100, 1, 50)
    .dropdown("Color favorito", ["Rojo", "Verde", "Azul", "Amarillo"], 2)
    .show(player);
  if (!data) return openMainMenu(player);

  player.sendMessage("§e--- Resultado del formulario ---");
  player.sendMessage(`§7Nombre: §f${data.Nombre}`);
  player.sendMessage(`§7Partículas: §f${data["¿Activar partículas?"] ? "Sí" : "No"}`);
  player.sendMessage(`§7Nivel: §f${data.Nivel}`);
  player.sendMessage(`§7Color: §f${data["Color favorito"].value}`);
}

/* -------------------------------------------------------------------------- */
/* Acerca de                                                                  */
/* -------------------------------------------------------------------------- */

async function openAbout(player) {
  const wantsMenu = await confirm(
    player,
    "§l§bUI Addons",
    "§7Este addon te permite crear UIs personalizadas con el Script API de Bedrock.\n\n" +
      "§7Ábrelo con el objeto §fAbridor de Menú §7o escribiendo §f.menu §7en el chat.\n\n" +
      "§7¿Volver al menú principal?",
    "§aSí, volver",
    "§7Cerrar"
  );
  if (wantsMenu) await openMainMenu(player);
}
