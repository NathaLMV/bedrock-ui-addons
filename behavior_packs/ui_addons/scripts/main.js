/**
 * main.js
 * -----------------------------------------------------------------------------
 * Punto de entrada del Behavior Pack. Registra las formas de abrir las UIs:
 *
 *   1. Objeto "Abridor de Menú" (ui:menu_opener) -> al usarlo abre el menú.
 *   2. Comando de chat: ".menu", ".ui" o "!menu" -> abre el menú.
 *
 * A los jugadores se les entrega el objeto la primera vez que entran al mundo.
 * -----------------------------------------------------------------------------
 */

import { world, system, ItemStack } from "@minecraft/server";
import { openMainMenu } from "./ui/menus.js";

const OPENER_ITEM = "ui:menu_opener";
const CHAT_COMMANDS = [".menu", ".ui", "!menu"];

/* -------------------------------------------------------------------------- */
/* Entregar el objeto abridor en el primer ingreso                            */
/* -------------------------------------------------------------------------- */

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  const player = event.player;
  if (player.getDynamicProperty("ui:received_opener")) return;

  giveOpener(player);
  player.setDynamicProperty("ui:received_opener", true);
  player.sendMessage(
    "§b[UI Addons] §7Usa el §fAbridor de Menú §7o escribe §f.menu §7para abrir tus UIs."
  );
});

function giveOpener(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory")?.container;
    inventory?.addItem(new ItemStack(OPENER_ITEM, 1));
  } catch (e) {
    // Si el objeto no está disponible, el comando de chat sigue funcionando.
  }
}

/* -------------------------------------------------------------------------- */
/* Abrir el menú al usar el objeto                                            */
/* -------------------------------------------------------------------------- */

world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack?.typeId !== OPENER_ITEM) return;
  const player = event.source;
  // Se ejecuta en el siguiente tick para evitar abrir la UI dentro del evento.
  system.run(() => openMainMenu(player));
});

/* -------------------------------------------------------------------------- */
/* Abrir el menú con un comando de chat                                       */
/* -------------------------------------------------------------------------- */

world.beforeEvents.chatSend.subscribe((event) => {
  const message = event.message.trim().toLowerCase();
  if (!CHAT_COMMANDS.includes(message)) return;

  event.cancel = true; // No mostrar el comando en el chat.
  const player = event.sender;
  // forceShow dentro del menú reintenta si el chat aún está abierto (UserBusy).
  system.run(() => openMainMenu(player));
});
