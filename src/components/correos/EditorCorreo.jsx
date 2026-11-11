import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Placeholder from '@tiptap/extension-placeholder';
import { toast } from 'sonner';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, Heading1, Heading2, List, ListOrdered, Quote,
  AlignLeft, AlignCenter, AlignRight, Link as LinkIcon, Link2Off, ImagePlus, Minus, Undo2, Redo2, MousePointerClick, User,
} from 'lucide-react';
import { subirImagenCorreo } from '../../api/correos';

// Enlace que además puede llevar estilo (así se arma un "botón": enlace con fondo y esquinas redondeadas).
const EnlaceConEstilo = Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (el) => el.getAttribute('style'),
        renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
      },
    };
  },
});

const ESTILO_BOTON = 'display:inline-block;padding:12px 24px;background-color:#6E3848;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold';

// Colores pensados para la marca; el último vuelve al color normal del texto.
const COLORES = [
  { valor: '#2A1F22', nombre: 'Texto' },
  { valor: '#6E3848', nombre: 'Ciruela' },
  { valor: '#C17A5E', nombre: 'Terracota' },
  { valor: '#B42318', nombre: 'Rojo' },
  { valor: '#2F7D4F', nombre: 'Verde' },
  { valor: '#2563EB', nombre: 'Azul' },
  { valor: '#7A6B6E', nombre: 'Gris' },
];

function Boton({ onClick, activo, titulo, children, disabled }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={activo ? 'true' : 'false'}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm transition disabled:opacity-40 ${
        activo ? 'bg-rose-light text-rose' : 'text-text-secondary hover:bg-rose-light/70 hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}

const Separador = () => <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />;

export function EditorCorreo({ valorInicial, onChange }) {
  const [panel, setPanel] = useState(null); // null | 'enlace' | 'boton'
  const [url, setUrl] = useState('https://');
  const [textoBoton, setTextoBoton] = useState('Quiero más información');
  const [subiendo, setSubiendo] = useState(false);
  const inputImagen = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextStyle,
      Color,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      EnlaceConEstilo.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: 'Escribe tu mensaje aquí… Usa {nombre} para saludar a cada estudiante por su nombre.' }),
    ],
    content: valorInicial || '',
    onUpdate: ({ editor: ed }) => onChange?.(ed.isEmpty ? '' : ed.getHTML()),
    editorProps: { attributes: { class: 'editor-correo-contenido', 'aria-label': 'Mensaje del correo', 'data-testid': 'editor-mensaje' } },
  });

  // Si el contenido inicial llega después (al abrir un borrador), se carga una sola vez.
  const cargado = useRef(false);
  useEffect(() => {
    if (editor && valorInicial && !cargado.current) {
      editor.commands.setContent(valorInicial, false);
      cargado.current = true;
    }
  }, [editor, valorInicial]);

  if (!editor) return null;

  const abrirPanel = (tipo) => {
    if (tipo === 'enlace') setUrl(editor.getAttributes('link').href || 'https://');
    setPanel(panel === tipo ? null : tipo);
  };

  const aplicarEnlace = () => {
    if (!/^(https?:\/\/|mailto:|tel:)\S+$/i.test(url.trim())) {
      toast.error('Escribe una dirección válida, por ejemplo https://englishroseacademy.cl');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
    setPanel(null);
  };

  const insertarBoton = () => {
    if (!/^(https?:\/\/|mailto:|tel:)\S+$/i.test(url.trim()) || !textoBoton.trim()) {
      toast.error('El botón necesita un texto y una dirección válida (https://…)');
      return;
    }
    editor.chain().focus().insertContent([
      { type: 'text', text: textoBoton.trim(), marks: [{ type: 'link', attrs: { href: url.trim(), style: ESTILO_BOTON } }] },
    ]).run();
    setPanel(null);
  };

  const subirImagen = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) { toast.error('La imagen pesa más de 5 MB. Usa una más liviana.'); return; }
    setSubiendo(true);
    try {
      const resp = await subirImagenCorreo(archivo);
      editor.chain().focus().setImage({ src: resp.data.url, alt: archivo.name.replace(/\.[^.]+$/, '') }).run();
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo subir la imagen');
    } finally {
      setSubiendo(false);
    }
  };

  const colorActual = editor.getAttributes('textStyle').color;

  return (
    <div className="overflow-hidden rounded-2xl border border-border-input bg-white focus-within:border-rose focus-within:ring-2 focus-within:ring-rose/20">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-[#FBF7F2] px-2 py-1.5" role="toolbar" aria-label="Formato del texto">
        <Boton titulo="Deshacer" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}><Undo2 className="h-4 w-4" /></Boton>
        <Boton titulo="Rehacer" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}><Redo2 className="h-4 w-4" /></Boton>
        <Separador />
        <Boton titulo="Título grande" activo={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="h-4 w-4" /></Boton>
        <Boton titulo="Subtítulo" activo={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></Boton>
        <Separador />
        <Boton titulo="Negrita" activo={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Boton>
        <Boton titulo="Cursiva" activo={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Boton>
        <Boton titulo="Subrayado" activo={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></Boton>
        <Boton titulo="Tachado" activo={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Boton>
        <Separador />
        <div className="flex items-center gap-1 px-1" role="group" aria-label="Color del texto">
          {COLORES.map((c) => (
            <button
              key={c.valor}
              type="button"
              title={`Color: ${c.nombre}`}
              aria-label={`Color ${c.nombre}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => (c.valor === '#2A1F22' ? editor.chain().focus().unsetColor().run() : editor.chain().focus().setColor(c.valor).run())}
              className={`h-5 w-5 rounded-full border transition hover:scale-110 ${colorActual === c.valor ? 'ring-2 ring-rose ring-offset-1' : 'border-white/70'}`}
              style={{ backgroundColor: c.valor }}
            />
          ))}
        </div>
        <Separador />
        <Boton titulo="Alinear a la izquierda" activo={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}><AlignLeft className="h-4 w-4" /></Boton>
        <Boton titulo="Centrar" activo={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}><AlignCenter className="h-4 w-4" /></Boton>
        <Boton titulo="Alinear a la derecha" activo={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}><AlignRight className="h-4 w-4" /></Boton>
        <Separador />
        <Boton titulo="Lista con viñetas" activo={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></Boton>
        <Boton titulo="Lista numerada" activo={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Boton>
        <Boton titulo="Cita" activo={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Boton>
        <Boton titulo="Línea separadora" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus className="h-4 w-4" /></Boton>
        <Separador />
        <Boton titulo="Enlace" activo={editor.isActive('link') || panel === 'enlace'} onClick={() => abrirPanel('enlace')}><LinkIcon className="h-4 w-4" /></Boton>
        {editor.isActive('link') && (
          <Boton titulo="Quitar enlace" onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}><Link2Off className="h-4 w-4" /></Boton>
        )}
        <Boton titulo="Botón con enlace" activo={panel === 'boton'} onClick={() => abrirPanel('boton')}><MousePointerClick className="h-4 w-4" /></Boton>
        <Boton titulo={subiendo ? 'Subiendo imagen…' : 'Insertar imagen'} disabled={subiendo} onClick={() => inputImagen.current?.click()}><ImagePlus className="h-4 w-4" /></Boton>
        <input ref={inputImagen} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={subirImagen} data-testid="editor-subir-imagen" />
        <Separador />
        <button
          type="button"
          title="Se reemplaza por el nombre de cada estudiante"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().insertContent('{nombre}').run()}
          className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-rose transition hover:bg-rose-light/70"
        >
          <User className="h-3.5 w-3.5" /> Insertar nombre
        </button>
      </div>

      {panel && (
        <div className="flex flex-wrap items-end gap-3 border-b border-border bg-rose-light/40 px-3 py-3">
          {panel === 'boton' && (
            <label className="min-w-[10rem] flex-1 text-xs text-text-secondary">
              Texto del botón
              <input value={textoBoton} onChange={(e) => setTextoBoton(e.target.value)} maxLength={60} className="mt-1 w-full rounded-xl border border-border-input bg-white px-3 py-2 text-sm text-text-primary outline-none focus:border-rose" />
            </label>
          )}
          <label className="min-w-[14rem] flex-[2] text-xs text-text-secondary">
            Dirección del enlace
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (panel === 'boton' ? insertarBoton : aplicarEnlace)(); } }}
              placeholder="https://…"
              autoFocus
              className="mt-1 w-full rounded-xl border border-border-input bg-white px-3 py-2 text-sm text-text-primary outline-none focus:border-rose"
            />
          </label>
          <button type="button" onClick={panel === 'boton' ? insertarBoton : aplicarEnlace} className="rounded-full bg-rose px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-hover">
            {panel === 'boton' ? 'Insertar botón' : 'Aplicar enlace'}
          </button>
          <button type="button" onClick={() => setPanel(null)} className="rounded-full px-3 py-2 text-sm text-text-secondary transition hover:bg-white">Cancelar</button>
        </div>
      )}

      <EditorContent editor={editor} className="editor-correo" />
    </div>
  );
}

export default EditorCorreo;
