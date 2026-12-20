"""Diorama de prueba en Blender: el campo de Nix en 3D, con Apocalipsis, luz física y su sonido.

  python3 tools/blender/diorama.py salida.mp4 [--cycles] [--hora 17.5]       animación de 3 s con sonido
  python3 tools/blender/diorama.py salida.png --still [--cycles]              solo el cuadro del impacto

Con python3 prepara las figuras (PIL), después se corre a sí mismo dentro de `blender -b` para armar y
renderizar la escena, y al final ffmpeg le pone el sonido. EEVEE por defecto (segundos por cuadro);
--cycles hace path tracing en el procesador (minutos por cuadro: mejor con --still).
El mapa es el piso y las figuras son carteles parados: árboles y paredes siguen pintados en el piso
(para pararlos hace falta la capa 3 de AO, que sale de tools/arte/mapas.py con AO_VENDOR).
"""
import json
import math
import os
import subprocess
import sys

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
FPS, CAST, TOTAL = 24, 13, 72          # cuadros: se lanza a los 0,5 s y dura 3 s
TILT = math.radians(50)                # cámara: grados desde la vertical
S, Z = 1 / math.cos(TILT), 1 / math.sin(TILT)  # estiran piso y figuras para que se vean como en AO
TEAM = [('mago', 'you'), ('clerigo', 'you'), ('guerrero', 'you'), ('asesino', 'foe'), ('druida', 'foe'), ('cazador', 'foe')]
TARGET = 4                             # el druida del medio, del lado rival
TORCHES = [(70, 70), (470, 190)]       # en píxeles de lo que se ve, como en el taller


def kelvin(k):
    t = k / 100
    r = 255 if t <= 66 else 329.7 * (t - 60) ** -.1332
    g = 99.47 * math.log(t) - 161.12 if t <= 66 else 288.12 * (t - 60) ** -.0755
    b = 255 if t >= 66 else 0 if t <= 19 else 138.52 * math.log(t - 10) - 305.04
    return tuple(min(1, max(0, x / 255)) ** 2.2 for x in (r, g, b))


# ---------- con python3: figuras, cuadros del efecto, render y sonido ----------
def prep(out, args):
    from PIL import Image
    work = os.path.join(os.path.dirname(os.path.abspath(out)), 'diorama-tmp')
    os.makedirs(os.path.join(work, 'fx'), exist_ok=True)
    os.makedirs(os.path.join(work, 'cuadros'), exist_ok=True)
    M = json.load(open(os.path.join(ASSETS, 'manifest.json')))
    Q, mp = M['equipo'], next(m for m in M['maps'] if m['id'] == 'nix')
    W, H = Q['size']
    vx, vy = mp['view'][0] * 32, mp['view'][1] * 32
    heroes = []
    for i, ((c, v), (tx, ty, _)) in enumerate(zip(TEAM, mp['you'] + mp['foe'])):
        g = M['heroes'][c]['default']
        anc = Q['piezas']['cuerpo'][str(g['cuerpo'])].get('ancla', {}).get(v, [0, 0])
        im = Image.new('RGBA', (W, H))
        for s in ('cuerpo', 'cabeza', 'casco', 'arma', 'escudo'):  # de abajo hacia arriba
            if s in g:
                src = Image.open(os.path.join(ASSETS, Q['path'].format(tipo=s, n=g[s], vista=v))).convert('RGBA').crop((0, 0, W, H))
                layer = Image.new('RGBA', (W, H))
                layer.paste(src, tuple(anc) if s in ('cabeza', 'casco') else (0, 0), src)
                im.alpha_composite(layer)
        path = os.path.join(work, f'heroe-{i}.png')
        im.save(path)
        heroes.append({'img': path, 'px': tx * 32 - Q['tile'][0], 'py': ty * 32 - Q['tile'][1], 'w': W, 'h': H, 'foot': (ty + 1) * 32})
    # Apocalipsis: un cuadro de AO por cada dos de video, y el del golpe se sostiene (hit stop)
    f, card = M['fx']['13'], M['cards']['apocalipsis']
    sheet = Image.open(os.path.join(ASSETS, f['sheet'])).convert('RGBA')
    fw, fh = f['frame']
    hit = int(f['frames'] * .35)
    seq = [k for k in range(f['frames']) for _ in (0, 1)]
    seq[2 * hit:2 * hit] = [hit] * 4
    for n, k in enumerate(seq):
        sheet.crop((k * fw, 0, (k + 1) * fw, fh)).save(os.path.join(work, 'fx', f'{n + 1:04d}.png'))
    px = [p for p in sheet.get_flattened_data() if p[3] > 0]
    w = [p[3] * sum(p[:3]) for p in px]
    col = [sum(p[c] * x for p, x in zip(px, w)) for c in range(3)]
    col = [(c / max(col)) ** 2.2 for c in col]
    t = mp[('you' if TARGET < 3 else 'foe')][TARGET % 3]
    meta = {
        'map': os.path.abspath(os.path.join(ASSETS, mp['background'])), 'size': mp['size'], 'view': [vx, vy, *[x * 32 for x in mp['view'][2:]]],
        'heroes': heroes, 'target': TARGET, 'impact': CAST + 2 * hit + 2,
        'fx': {'dir': os.path.join(work, 'fx'), 'n': len(seq), 'px': t[0] * 32 + f['offset'][0], 'py': t[1] * 32 + f['offset'][1], 'w': fw, 'h': fh, 'foot': (t[1] + 1) * 32, 'col': col},
        'torches': [[x + vx, y + vy] for x, y in TORCHES],
        'hora': float(args[args.index('--hora') + 1]) if '--hora' in args else 17.5,
        'cycles': '--cycles' in args, 'still': '--still' in args,
        'frames': os.path.join(work, 'cuadros') + '/', 'out': os.path.abspath(out),
    }
    mj = os.path.join(work, 'meta.json')
    json.dump(meta, open(mj, 'w'))
    subprocess.run(['blender', '-b', '--factory-startup', '--python', os.path.abspath(__file__), '--', mj], check=True)
    if meta['still']:
        return print('listo', out)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-start_number', '1', '-i', meta['frames'] + '%04d.png',
                    '-i', os.path.join(ASSETS, card['sound']), '-filter_complex', f'[1]adelay={(CAST - 1) * 1000 // FPS}:all=1,apad[a]',
                    '-map', '0:v', '-map', '[a]', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-c:a', 'aac', out], check=True)
    print('listo', out)


# ---------- dentro de Blender: la escena ----------
def build(meta):
    import bpy
    import random
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps, sc.frame_start, sc.frame_end = FPS, 1, TOTAL
    ground = lambda px, py: (px / 32, -py / 32 * S)

    def material(name, img, emit=0.0, alpha=True):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.use_transparent_shadow = True
        nt = m.node_tree
        bsdf = nt.nodes['Principled BSDF']
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image, tex.interpolation = img, 'Closest'
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        if alpha:
            nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
        bsdf.inputs['Roughness'].default_value = .85
        if emit:
            nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
            bsdf.inputs['Emission Strength'].default_value = emit
        return m, tex, bsdf

    def mesh(name, verts, uvs, mat):
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], [list(range(len(verts)))])
        uv = me.uv_layers.new()
        for i, l in enumerate(me.loops):
            uv.data[i].uv = uvs[l.vertex_index]
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        sc.collection.objects.link(ob)
        return ob

    # piso: el mapa entero, con un poco de relieve sacado de su propio brillo
    gw, gh = meta['size'][0], meta['size'][1] * S
    gm, gtex, gb = material('piso', bpy.data.images.load(meta['map']), alpha=False)
    bump = gm.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = .5, .03
    gm.node_tree.links.new(gtex.outputs['Color'], bump.inputs['Height'])
    gm.node_tree.links.new(bump.outputs['Normal'], gb.inputs['Normal'])
    mesh('piso', [(0, -gh, 0), (gw, -gh, 0), (gw, 0, 0), (0, 0, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], gm)

    # figuras: carteles parados con el pie en su baldosa; el origen queda en el pie, para aplastarlas desde ahí
    def card(name, d, mat):
        ww = d['w'] / 32
        z0, z1 = (d['foot'] - d['py'] - d['h']) / 32 * Z, (d['foot'] - d['py']) / 32 * Z
        ob = mesh(name, [(-ww / 2, 0, z0), (ww / 2, 0, z0), (ww / 2, 0, z1), (-ww / 2, 0, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat)
        x, y = ground(d['px'] + d['w'] / 2, d['foot'])
        ob.location = (x, y, 0)
        return ob
    hero_obs = []
    for i, h in enumerate(meta['heroes']):
        m, _, b = material(f'heroe-{i}', bpy.data.images.load(h['img']))
        b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
        hero_obs.append((card(f'heroe-{i}', h, m), b))

    # Apocalipsis: los cuadros como secuencia de imágenes en un cartel que emite luz, más una luz de su color
    fx = meta['fx']
    img = bpy.data.images.load(os.path.join(fx['dir'], '0001.png'))
    img.source = 'SEQUENCE'
    fm, ftex, _ = material('apocalipsis', img, emit=2.5)
    ftex.image_user.frame_duration, ftex.image_user.frame_start, ftex.image_user.use_auto_refresh = fx['n'], CAST, True
    fob = card('apocalipsis', fx, fm)
    fob.location.y -= .08  # adelante del druida
    for f, hide in ((1, True), (CAST, False), (CAST + fx['n'], True)):
        fob.hide_render = hide
        fob.keyframe_insert('hide_render', frame=f)

    tx, ty = fob.location.x, fob.location.y
    spell = bpy.data.lights.new('luz-hechizo', 'POINT')
    spell.color, spell.shadow_soft_size = fx['col'], .4
    lo = bpy.data.objects.new('luz-hechizo', spell)
    lo.location = (tx, ty - .3, 1.2)
    sc.collection.objects.link(lo)
    for f in range(1, TOTAL + 1):
        k = (f - CAST) / fx['n']
        spell.energy = 0 if not 0 <= k <= 1 else 1500 * math.sin(math.pi * k) ** .7 * random.uniform(.8, 1.1)
        spell.keyframe_insert('energy', frame=f)

    # golpe: el druida se aplasta y estira, destella en blanco y la cámara tiembla
    tob, tb = hero_obs[meta['target']]
    hit = meta['impact']
    for f, sx, sz, e in ((hit - 1, 1, 1, 0), (hit + 1, 1.22, .78, 4), (hit + 4, .9, 1.1, 1), (hit + 8, 1.03, .97, 0), (hit + 12, 1, 1, 0)):
        tob.scale = (sx, 1, sz)
        tob.keyframe_insert('scale', frame=f)
        tb.inputs['Emission Strength'].default_value = e
        tb.inputs['Emission Strength'].keyframe_insert('default_value', frame=f)

    # antorchas: luz puntual que titila y una llamita que se ve
    flame = bpy.data.materials.new('llama')
    flame.use_nodes = True
    fb = flame.node_tree.nodes['Principled BSDF']
    fb.inputs['Emission Color'].default_value, fb.inputs['Emission Strength'].default_value = (1, .45, .12, 1), 40
    for i, (px, py) in enumerate(meta['torches']):
        x, y = ground(px, py)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.06, location=(x, y, .5))
        bpy.context.object.data.materials.append(flame)
        li = bpy.data.lights.new(f'antorcha-{i}', 'POINT')
        li.color, li.shadow_soft_size = kelvin(1900), .1
        ob = bpy.data.objects.new(f'antorcha-{i}', li)
        ob.location = (x, y, .55)
        sc.collection.objects.link(ob)
        for f in range(1, TOTAL + 1, 2):
            li.energy = 350 * random.uniform(.75, 1.05)
            li.keyframe_insert('energy', frame=f)

    # sol y cielo físico según la hora (a la tarde viene del oeste: de la izquierda)
    h = meta['hora']
    el = max(math.radians(4), math.radians(70) * math.sin((h - 6) / 12 * math.pi))
    az = math.radians(90 - (h - 6) / 12 * 180)
    sun = bpy.data.lights.new('sol', 'SUN')
    sun.energy, sun.angle = 4, math.radians(1.5)
    sun.color = tuple(1 + (c - 1) * .6 for c in kelvin(2000 + 4000 * min(1, el / math.radians(40))))
    so = bpy.data.objects.new('sol', sun)
    so.rotation_euler = (math.pi / 2 - el, 0, az)
    sc.collection.objects.link(so)
    world = bpy.data.worlds.new('cielo')
    world.use_nodes = True
    sc.world = world
    sky = world.node_tree.nodes.new('ShaderNodeTexSky')
    sky.sky_type, sky.sun_disc, sky.sun_elevation, sky.sun_rotation = 'MULTIPLE_SCATTERING', False, el, az + math.pi
    bg = world.node_tree.nodes['Background']
    bg.inputs['Strength'].default_value = .25
    world.node_tree.links.new(sky.outputs['Color'], bg.inputs['Color'])

    # bruma: un volumen sobre todo el campo, para los rayos de luz
    bpy.ops.mesh.primitive_cube_add(location=(gw / 2, -gh / 2, 2))
    vol = bpy.context.object
    vol.scale = (gw / 2, gh / 2, 2)
    vm = bpy.data.materials.new('bruma')
    vm.use_nodes = True
    vm.node_tree.nodes.remove(vm.node_tree.nodes['Principled BSDF'])
    pv = vm.node_tree.nodes.new('ShaderNodeVolumePrincipled')
    pv.inputs['Density'].default_value, pv.inputs['Anisotropy'].default_value = .008, .5
    vm.node_tree.links.new(pv.outputs['Volume'], vm.node_tree.nodes['Material Output'].inputs['Volume'])
    vol.data.materials.append(vm)

    # cámara ortográfica inclinada, encuadrando lo mismo que el juego
    vx, vy, vw, vh = meta['view']
    cx, cy = ground(vx + vw / 2, vy + vh / 2)
    cam = bpy.data.cameras.new('camara')
    cam.type, cam.ortho_scale, cam.clip_end = 'ORTHO', vw / 32, 200
    co = bpy.data.objects.new('camara', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    base = (cx, cy - 40 * math.sin(TILT), 40 * math.cos(TILT))
    co.rotation_euler = (TILT, 0, 0)
    for f in range(1, TOTAL + 1):
        a = max(0, 1 - (f - hit) / 14) ** 2 if f >= hit else 0
        co.location = (base[0] + random.uniform(-1, 1) * .3 * a, base[1], base[2] + random.uniform(-1, 1) * .3 * a)
        co.keyframe_insert('location', frame=f)

    r = sc.render
    r.resolution_x, r.resolution_y = 1360, 640
    sc.view_settings.view_transform = 'AgX'
    if meta['cycles']:
        r.engine = 'CYCLES'
        sc.cycles.samples, sc.cycles.use_denoising = 96, True
    else:
        r.engine = 'BLENDER_EEVEE'
        sc.eevee.taa_render_samples, sc.eevee.use_raytracing, sc.eevee.use_volumetric_shadows = 32, True, True
    # bloom en el compositor; si esta versión de Blender lo arma distinto, se sigue sin él
    try:
        ng = bpy.data.node_groups.new('post', 'CompositorNodeTree')
        ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl, gl, out = ng.nodes.new('CompositorNodeRLayers'), ng.nodes.new('CompositorNodeGlare'), ng.nodes.new('NodeGroupOutput')
        for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', 1.0), ('Strength', .6), ('Size', .6)):
            if k in gl.inputs:
                gl.inputs[k].default_value = v
        ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
        ng.links.new(gl.outputs['Image'], out.inputs['Image'])
        sc.compositing_node_group = ng
    except Exception as e:  # noqa: BLE001
        print('sin bloom:', e)
    if meta['still']:
        sc.frame_set(hit + 2)
        r.filepath = meta['out']
        bpy.ops.render.render(write_still=True)
    else:
        r.filepath = meta['frames']
        bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    if '--' in sys.argv:  # dentro de Blender
        build(json.load(open(sys.argv[sys.argv.index('--') + 1])))
    elif len(sys.argv) < 2:
        sys.exit(__doc__)
    else:
        prep(sys.argv[1], sys.argv[2:])
