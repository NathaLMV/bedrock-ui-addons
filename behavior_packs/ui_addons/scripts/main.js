/**
 * main.js
 * -----------------------------------------------------------------------------
 * Punto de entrada del Behavior Pack. Registra varias formas de abrir las UIs,
 * cada una protegida con try/catch para que, si una API no existe en tu versión
 * de Minecraft, las demás sigan funcionando (y el pack NO falle al cargar):
 *
 *   1. Objeto "Abridor de Menú" (ui:menu_opener)  -> al usarlo abre el menú.
 *   2. Brújula renombrada "Abridor de Menú"        -> respaldo sin objeto custom.
 *   3. Comando /scriptevent ui:menu                -> 100% estable.
 *   4. Comando de chat: .menu / .ui / !menu        -> si tu versión lo permite.
 *
 * A los jugadores se les entrega el abridor la primera vez que entran al mundo.
 * -----------------------------------------------------------------------------
 */

import { world, system, ItemStack } from "@minecraft/server";
import { openMainMenu } from "./ui/menus.js";

const OPENER_ITEM = "ui:menu_opener";
const OPENER_NAME = "§b§lAbridor de Menú";
const CHAT_COMMANDS = [".menu", ".ui", "!menu"];

/** Abre el menú principal en el siguiente tick, ignorando errores async. */
function open(player) {
  if (!player) return;
  system.run(() => {
    openMainMenu(player).catch((e) => {
      try {
        player.sendMessage("§cError al abrir el menú: " + e);
      } catch {}
    });
  });
}

/** Entrega el abridor: intenta el objeto custom y, si falla, una brújula. */
function giveOpener(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory")?.container;
    if (!inventory) return;
    try {
      inventory.addItem(new ItemStack(OPENER_ITEM, 1));
      return;
    } catch (e) {
      // El objeto custom no se registró (otra versión, etc.): usa brújula.
      const compass = new ItemStack("minecraft:compass", 1);
      compass.nameTag = OPENER_NAME;
      inventory.addItem(compass);
    }
  } catch (e) {
    // Sin inventario disponible: quedan el chat y /scriptevent.
  }
}

/* -------------------------------------------------------------------------- */
/* 0. Entregar el abridor en el primer ingreso                                */
/* -------------------------------------------------------------------------- */

try {
  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    const player = event.player;
    if (player.getDynamicProperty("ui:received_opener")) return;

    giveOpener(player);
    player.setDynamicProperty("ui:received_opener", true);
    player.sendMessage(
      "§b[UI Addons] §7Abre el menú con el §fAbridor de Menú§7, con §f/scriptevent ui:menu §7o §f.menu"
    );
  });
} catch (e) {
  console.warn("[UI Addons] playerSpawn no disponible: " + e);
}

/* -------------------------------------------------------------------------- */
/* 1 + 2. Abrir el menú al usar el objeto custom o la brújula renombrada       */
/* -------------------------------------------------------------------------- */

try {
  world.afterEvents.itemUse.subscribe((event) => {
    const item = event.itemStack;
    if (!item) return;
    const isOpener =
      item.typeId === OPENER_ITEM ||
      (item.typeId === "minecraft:compass" && item.nameTag === OPENER_NAME);
    if (isOpener) open(event.source);
  });
} catch (e) {
  console.warn("[UI Addons] itemUse no disponible: " + e);
}

/* -------------------------------------------------------------------------- */
/* 3. Abrir con /scriptevent ui:menu  (siempre disponible)                    */
/* -------------------------------------------------------------------------- */

try {
  system.afterEvents.scriptEventReceive.subscribe((event) => {
    if (event.id !== "ui:menu") return;
    open(event.sourceEntity);
  });
} catch (e) {
  console.warn("[UI Addons] scriptEventReceive no disponible: " + e);
}

/* -------------------------------------------------------------------------- */
/* 4. Abrir con un comando de chat (sólo si tu versión expone chatSend)        */
/* -------------------------------------------------------------------------- */

try {
  // En algunas versiones del API estable, world.beforeEvents.chatSend no existe.
  // El acceso protegido evita que el pack falle al cargar ("pack no cargado").
  const chatSend = world.beforeEvents?.chatSend;
  if (chatSend) {
    chatSend.subscribe((event) => {
      const message = event.message.trim().toLowerCase();
      if (!CHAT_COMMANDS.includes(message)) return;
      event.cancel = true; // No mostrar el comando en el chat.
      open(event.sender);
    });
  }
} catch (e) {
  console.warn("[UI Addons] chatSend no disponible: " + e);
}
