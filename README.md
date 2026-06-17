# bedrock-ui-addons

Addon (Behavior Pack) para **Minecraft Bedrock** que permite **crear y mostrar UIs
personalizadas** desde dentro del juego usando el **Script API** (`@minecraft/server`
y `@minecraft/server-ui`).

Incluye dos cosas:

1. **Un mini-framework declarativo** para construir UIs sin pelearte con los
   índices de respuesta de los formularios.
2. **Menús de ejemplo funcionales** que ya hacen cosas útiles en el juego
   (curarte, cambiar el clima, teletransportarte, dar objetos, formularios…).

---

## 🎮 Cómo se usa en el juego

Al entrar al mundo recibes el objeto **Abridor de Menú** (una brújula si tu
versión no admite objetos personalizados). Puedes abrir la UI de varias formas:

- **Usa el objeto** "Abridor de Menú" (clic derecho / mantener pulsado).
- **Comando**: `/scriptevent ui:menu` — funciona en cualquier versión.
- **Chat**: `.menu`, `.ui` o `!menu` — sólo si tu versión expone el evento de chat.

> Cada método está protegido por separado: si una API no existe en tu versión,
> las demás siguen funcionando y el pack se carga igualmente.

El menú principal da acceso a:

| Opción                | Qué hace                                                        |
| --------------------- | --------------------------------------------------------------- |
| Acciones de Jugador   | Curarte, limpiar efectos, cambiar el modo de juego.            |
| Ajustes del Mundo     | Día / noche, clima despejado, lluvia, tormenta.               |
| Teletransporte        | A tu punto de aparición o a coordenadas personalizadas.        |
| Dar Objetos           | Elegir objeto + cantidad con un formulario.                    |
| Formulario Demo       | Ejemplo con texto, toggle, slider y dropdown.                  |
| Acerca de             | Diálogo de confirmación de ejemplo.                            |

---

## 📦 Instalación

1. Copia la carpeta `behavior_packs/ui_addons` dentro de la carpeta
   `development_behavior_packs` de Minecraft:
   - **Windows**:
     `%localappdata%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\development_behavior_packs`
   - **Android**:
     `/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/development_behavior_packs`
2. Crea o edita un mundo y, en **Comportamientos**, activa **UI Addons**.
3. Activa la opción **Beta APIs / APIs experimentales** en los ajustes del mundo
   (necesario para el Script API).
4. ¡Entra al mundo y abre el menú!

> También puedes empaquetar la carpeta como `.mcpack` (comprime el contenido y
> renombra la extensión) para instalarlo con un toque.

---

## 🧩 Estructura del proyecto

```
behavior_packs/ui_addons/
├── manifest.json            Manifiesto del pack (módulos data + script)
├── items/
│   └── menu_opener.json     Objeto "Abridor de Menú" (icono de brújula vanilla)
├── texts/
│   ├── languages.json
│   ├── en_US.lang
│   └── es_ES.lang
└── scripts/
    ├── main.js              Eventos: dar objeto, abrir por item/chat
    └── ui/
        ├── framework.js     Framework reutilizable: ActionMenu, Modal, confirm
        └── menus.js         Menús de ejemplo
```

---

## 🛠️ Crear tu propia UI

El framework (`scripts/ui/framework.js`) ofrece tres bloques:

### Menú de botones — `ActionMenu`

```js
import { ActionMenu } from "./ui/framework.js";

await new ActionMenu("§l§bMi Menú")
  .body("§7Elige una opción:")
  .button("§aCurarme", "textures/items/apple_golden", (player) => {
    player.runCommand("effect @s instant_health 1 255 true");
  })
  .button("§7Cerrar", undefined, () => {})
  .show(player);
```

Cada botón recibe su propio callback: olvídate de comprobar `response.selection`.

### Formulario de entrada — `Modal`

```js
import { Modal } from "./ui/framework.js";

const data = await new Modal("Ajustes")
  .text("Nombre", "Tu apodo...", player.name)
  .toggle("Volar", false)
  .slider("Velocidad", 1, 10, 1, 5)
  .dropdown("Modo", ["Survival", "Creative"], 0)
  .show(player);

if (data) {
  player.sendMessage(`Hola ${data.Nombre}, modo: ${data.Modo.value}`);
}
```

Devuelve un objeto `{ etiqueta: valor }`. Los `dropdown` devuelven
`{ index, value }`. Si el jugador cancela, devuelve `undefined`.

### Confirmación sí / no — `confirm`

```js
import { confirm } from "./ui/framework.js";

const ok = await confirm(player, "¿Seguro?", "Esto borrará tu inventario.");
if (ok) player.runCommand("clear @s");
```

### Bonus — `forceShow`

Helper que reintenta mostrar un formulario si el jugador está ocupado
(`UserBusy`, p.ej. el chat aún abierto). El framework ya lo usa internamente.

---

## 🔧 Notas técnicas

- **Versiones del API** (en `manifest.json`): `@minecraft/server` `1.13.0` y
  `@minecraft/server-ui` `1.2.0`. Si tu versión de Minecraft pide otra versión,
  ajústalas ahí (el juego te indicará la versión esperada en el log de contenido).
- Requiere activar **Beta APIs** en el mundo.
- No necesita un Resource Pack: el objeto reutiliza el icono vanilla de la
  brújula. Si quieres una textura propia, añade un Resource Pack con
  `textures/item_texture.json`.

---

## 📄 Licencia

Uso libre. Modifícalo y construye tus propias UIs. 🛠️
