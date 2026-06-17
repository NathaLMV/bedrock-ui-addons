/**
 * framework.js
 * -----------------------------------------------------------------------------
 * Pequeño framework declarativo para construir UIs personalizadas en Minecraft
 * Bedrock sobre @minecraft/server-ui. En lugar de manejar manualmente los
 * formularios y sus índices de respuesta, describes el menú y los handlers.
 *
 * Clases / helpers expuestos:
 *   - ActionMenu : menú de botones (ActionFormData) con callbacks por botón.
 *   - Modal      : formulario de entrada (ModalFormData) que devuelve un objeto.
 *   - confirm()  : diálogo sí / no (MessageFormData).
 *   - forceShow(): muestra un formulario reintentando si el jugador está ocupado
 *                  (chat o inventario abierto -> "UserBusy").
 * -----------------------------------------------------------------------------
 */

import { ActionFormData, ModalFormData, MessageFormData } from "@minecraft/server-ui";
import { system } from "@minecraft/server";

/** Espera `ticks` ticks del juego (20 ticks = 1 segundo). */
function waitTicks(ticks) {
  return new Promise((resolve) => system.runTimeout(resolve, ticks));
}

/**
 * Muestra un formulario reintentando mientras el jugador esté ocupado.
 * Cuando un formulario se abre justo después de cerrar el chat o el inventario,
 * Bedrock responde con cancelationReason === "UserBusy". Reintentamos un par de
 * veces con una pequeña pausa para que la UI aparezca igualmente.
 *
 * @param {import("@minecraft/server").Player} player
 * @param {ActionFormData|ModalFormData|MessageFormData} form
 * @param {number} retries
 * @returns {Promise<any|undefined>}
 */
export async function forceShow(player, form, retries = 10) {
  for (let i = 0; i < retries; i++) {
    const response = await form.show(player);
    if (response.canceled && response.cancelationReason === "UserBusy") {
      await waitTicks(10);
      continue;
    }
    return response;
  }
  return undefined;
}

/**
 * Menú de acciones: lista de botones, cada uno con su callback.
 *
 * Ejemplo:
 *   await new ActionMenu("Título")
 *     .body("Texto")
 *     .button("Curarme", "textures/items/apple_golden", (p) => heal(p))
 *     .show(player);
 */
export class ActionMenu {
  /** @param {string} title */
  constructor(title) {
    this.form = new ActionFormData();
    if (title) this.form.title(title);
    /** @type {Array<(player: any) => void | Promise<void>>} */
    this.handlers = [];
  }

  /** Texto del cuerpo del menú. */
  body(text) {
    this.form.body(text);
    return this;
  }

  /**
   * Añade un botón.
   * @param {string} text   Texto del botón.
   * @param {string|undefined} icon  Ruta de textura opcional (p.ej. "textures/items/diamond").
   * @param {(player: any) => void | Promise<void>} handler  Acción al pulsarlo.
   */
  button(text, icon, handler) {
    if (icon) this.form.button(text, icon);
    else this.form.button(text);
    this.handlers.push(handler ?? (() => {}));
    return this;
  }

  /**
   * Muestra el menú y ejecuta el handler del botón pulsado.
   * @param {import("@minecraft/server").Player} player
   */
  async show(player) {
    const res = await forceShow(player, this.form);
    if (!res || res.canceled) return;
    const handler = this.handlers[res.selection];
    if (handler) await handler(player);
  }
}

/**
 * Formulario de entrada. Devuelve un objeto { etiqueta: valor } al mostrarse.
 *
 * Ejemplo:
 *   const data = await new Modal("Ajustes")
 *     .toggle("Volar", false)
 *     .slider("Velocidad", 1, 10, 1, 5)
 *     .dropdown("Modo", ["Survival", "Creative"], 0)
 *     .text("Mensaje", "Escribe...", "")
 *     .show(player);
 *   if (data) { ... }
 */
export class Modal {
  /** @param {string} title */
  constructor(title) {
    this.form = new ModalFormData();
    if (title) this.form.title(title);
    /** @type {Array<{type: string, label: string, options?: string[]}>} */
    this.fields = [];
  }

  text(label, placeholder = "", defaultValue = "") {
    this.form.textField(label, placeholder, defaultValue);
    this.fields.push({ type: "text", label });
    return this;
  }

  toggle(label, defaultValue = false) {
    this.form.toggle(label, defaultValue);
    this.fields.push({ type: "toggle", label });
    return this;
  }

  slider(label, min, max, step = 1, defaultValue = min) {
    this.form.slider(label, min, max, step, defaultValue);
    this.fields.push({ type: "slider", label });
    return this;
  }

  dropdown(label, options, defaultIndex = 0) {
    this.form.dropdown(label, options, defaultIndex);
    this.fields.push({ type: "dropdown", label, options });
    return this;
  }

  /**
   * Muestra el formulario.
   * @returns {Promise<Record<string, any>|undefined>} undefined si se cancela.
   */
  async show(player) {
    const res = await forceShow(player, this.form);
    if (!res || res.canceled || !res.formValues) return undefined;
    const result = {};
    this.fields.forEach((field, i) => {
      let value = res.formValues[i];
      if (field.type === "dropdown") {
        value = { index: value, value: field.options[value] };
      }
      result[field.label] = value;
    });
    return result;
  }
}

/**
 * Diálogo de confirmación sí / no.
 * @returns {Promise<boolean>} true si el jugador confirma.
 */
export async function confirm(player, title, body, yesText = "§aConfirmar", noText = "§cCancelar") {
  const form = new MessageFormData()
    .title(title)
    .body(body)
    .button1(noText) // selection === 0
    .button2(yesText); // selection === 1
  const res = await forceShow(player, form);
  if (!res || res.canceled) return false;
  return res.selection === 1;
}
