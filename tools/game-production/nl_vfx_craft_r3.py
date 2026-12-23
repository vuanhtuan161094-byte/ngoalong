"""NGOA LONG — R3 offline craft. Transfer actual F01 3D surface/tube and
UV-flow shader from TMB; independent dragon / lightning / formation geometry.
No changes to game assets, event routing, P2 or Save. Render every frame at 60fps.
Editable .blend at contact pose + deterministic generation source are retained.
"""
import sys, math, json, hashlib, shutil, subprocess
from pathlib import Path
from math import sin,cos,pi,sqrt,exp
TMB_PIN="ecc6b487fc392d97e534989c068c32e55d28faa0"
BASELINE="13c5146816608bf6b813e6978ee28a2f73573b72"
PROFILES=("blade","dragon","lightning","strategy")
FPS=60; COUNT=60; CELL=320; RAW=384
def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def clamp(x):return max(0.,min(1.,x))
def ease(x):
    q=clamp(x);return q*q*(3-2*q)
def envelope(t):
    return ease(t/.13)*(1-ease((t-.67)/.33))
def pulse(t,c,w):return exp(-((t-c)/w)**2)
# BEGIN TRANSFER: tools/vfx/studio_v2/sword_production/f01_refoundation_3d/build_blender.py
def mat_flat(name,color,alpha,strength=1.0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;n.clear();l=m.node_tree.links
    o=n.new('ShaderNodeOutputMaterial');mix=n.new('ShaderNodeMixShader');t=n.new('ShaderNodeBsdfTransparent');e=n.new('ShaderNodeEmission')
    e.inputs['Color'].default_value=(*color,1);e.inputs['Strength'].default_value=strength
    mix.inputs[0].default_value=alpha;l.new(t.outputs[0],mix.inputs[1]);l.new(e.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],o.inputs['Surface'])
    m.diffuse_color=(*color,alpha)
    return m
def body_material(name,fade,phase,outer=False):
    # Directional, elongated UV flow with transparent interstices.
    # Independent 3D mesh layers share the cutting surface; no opaque fan fill.
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();l=m.node_tree.links
    uv=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(uv.outputs['UV'],sep.inputs[0])
    def op(kind,a,b=0):
        k=n.new('ShaderNodeMath');k.operation=kind
        for i,x in enumerate((a,b)):
            if isinstance(x,(int,float)):k.inputs[i].default_value=x
            else:l.new(x,k.inputs[i])
        return k.outputs[0]
    def noise(scale,shift,detail):
        vm=n.new('ShaderNodeVectorMath');vm.operation='MULTIPLY';l.new(uv.outputs['UV'],vm.inputs[0]);vm.inputs[1].default_value=scale
        v=n.new('ShaderNodeVectorMath');v.operation='ADD';l.new(vm.outputs[0],v.inputs[0]);v.inputs[1].default_value=shift
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=2.;t.inputs['Detail'].default_value=detail;t.inputs['Roughness'].default_value=.62;l.new(v.outputs[0],t.inputs['Vector'])
        return t.outputs['Fac']
    flow=noise((1.25,18.,1.),(-phase*.52,phase*.13,0.),2.4)
    fracture=noise((5.,26.,1.),(-phase*.41,-phase*.07,0.),1.6)
    u=sep.outputs['X'];v=sep.outputs['Y'];inv=op('SUBTRACT',1.,v)
    taper=op('POWER',op('MAXIMUM',op('SINE',op('MULTIPLY',u,pi)),0),.40)
    core=op('POWER',inv,10.)
    body=op('POWER',inv,.63)
    wisps=op('POWER',op('MAXIMUM',op('SUBTRACT',flow,.13),0),.76)
    broken=op('ADD',.37,op('MULTIPLY',fracture,.63))
    coverage=op('ADD',op('ADD',.15,op('MULTIPLY',op('MULTIPLY',wisps,broken),1.42)),op('MULTIPLY',core,.42))
    alpha=op('MULTIPLY',op('MULTIPLY',op('MULTIPLY',taper,body),coverage),fade*(.54 if outer else 1.))
    # Cool pale gold at the edge, warmer bronze in the turbulent wake.
    ramp=n.new('ShaderNodeValToRGB');l.new(op('ADD',op('MULTIPLY',inv,.88),op('MULTIPLY',flow,.12)),ramp.inputs[0]);cr=ramp.color_ramp
    cr.elements.remove(cr.elements[1]);cr.elements[0].color=(.18,.038,.008,1)
    for p,c in [(.18,(.30,.077,.013,1)),(.39,(.71,.22,.028,1)),(.62,(1,.55,.10,1)),(.86,(1,.82,.42,1)),(.96,(1,.98,.87,1)),(1.,(1,1,.97,1))]:
        cr.elements.new(p).color=c
    mix=n.new('ShaderNodeMixShader');l.new(alpha,mix.inputs[0])
    trans=n.new('ShaderNodeBsdfTransparent');em=n.new('ShaderNodeEmission');l.new(ramp.outputs[0],em.inputs['Color']);em.inputs['Strength'].default_value=1.32 if not outer else .96
    l.new(trans.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);o=n.new('ShaderNodeOutputMaterial');l.new(mix.outputs[0],o.inputs['Surface'])
    return m
def surface(name,fn,mat,nu=56,nv=16):
    vs=[];fs=[]
    for i in range(nu+1):
        for j in range(nv+1):vs.append(fn(i/nu,j/nv))
    for i in range(nu):
        for j in range(nv):
            a=i*(nv+1)+j;b=a+nv+1;fs.append((a,b,b+1,a+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    uv=mesh.uv_layers.new(name='EnergyUV')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            k=mesh.loops[li].vertex_index;uv.data[li].uv=(k//(nv+1)/nu,k%(nv+1)/nv)
    o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);o.data.materials.append(mat)
    return o
def tube(name,points,radii,mat,sides=7):
    # True variable-width tube mesh, with distinct ends and world-space depth.
    vs=[];fs=[]
    for i,p in enumerate(points):
        p=Vector(p);d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
        a=d.cross(Vector((0,0,1)))
        if a.length<.00001:a=d.cross(Vector((0,1,0)))
        a.normalize();b=d.cross(a).normalized()
        for j in range(sides):
            ang=2*pi*j/sides;vs.append(p+radii[i]*(a*cos(ang)+b*sin(ang)))
    for i in range(len(points)-1):
        for j in range(sides):
            a=i*sides+j;b=i*sides+(j+1)%sides;fs.append((a,b,b+sides,a+sides))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);o.data.materials.append(mat)
    return o
# END TRANSFER
def smooth_object(o):
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o
def add_mesh(name,verts,faces,mat):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);o.data.materials.append(mat)
    return smooth_object(o)
def path_tube(name,pts,rads,mat,sides=10):
    # Reuse original TMB parallel transported cross-section construction.
    return smooth_object(tube(name,pts,rads,mat,sides))
def tapered(name,fn,width,mat,n=36,tip=.002):
    pts=[fn(i/n) for i in range(n+1)]
    return path_tube(name,pts,[max(tip,width*(sin(pi*i/n)**.55)) for i in range(n+1)],mat)
def filament(name,pts,width,mat):
    return path_tube(name,pts,[max(.002,width*(1-.8*i/(len(pts)-1))) for i in range(len(pts))],mat,8)
def lit_energy(name,color,opacity,emission=.45,metal=.25):
    # Light-reactive curved skin, emission and Fresnel rim; noise changes the
    # surface material, not the geometry or source sprite color.
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();l=m.node_tree.links
    out=n.new('ShaderNodeOutputMaterial');mix=n.new('ShaderNodeMixShader')
    trans=n.new('ShaderNodeBsdfTransparent');bs=n.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=.32
    em=bs.inputs.get('Emission Color') or bs.inputs.get('Emission')
    em.default_value=(*color,1);bs.inputs['Emission Strength'].default_value=emission
    tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=6.;tex.inputs['Detail'].default_value=2.
    ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=tuple(c*.17 for c in color)+(1,)
    ramp.color_ramp.elements[1].color=tuple(min(1,c*1.25+.06) for c in color)+(1,)
    l.new(tex.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
    layer=n.new('ShaderNodeLayerWeight');edge=n.new('ShaderNodeMath');edge.operation='MULTIPLY_ADD'
    l.new(layer.outputs['Fresnel'],edge.inputs[0]);edge.inputs[1].default_value=.31*opacity;edge.inputs[2].default_value=.65*opacity
    l.new(edge.outputs[0],mix.inputs[0]);l.new(trans.outputs[0],mix.inputs[1]);l.new(bs.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs['Surface'])
    return m
def torus_band(name,r,width,z,mat,start=0,end=2*pi,steps=96):
    return surface(name,lambda u,v:((r+(v-.5)*width)*cos(start+(end-start)*u),(r+(v-.5)*width)*sin(start+(end-start)*u),z+.018*sin(pi*v)),mat,steps,4)
def ring(name,r,z,width,mat,start=0,end=2*pi,n=80):
    pts=[Vector((r*cos(start+(end-start)*i/n),r*sin(start+(end-start)*i/n),z)) for i in range(n+1)]
    return path_tube(name,pts,[width]*(n+1),mat,8)
def shockwave(t,color,loc=(0,0,.04),radius=1.9):
    q=clamp((t-.40)/.60);f=pulse(t,.57,.18)*.55
    if f<.015:return
    mat=mat_flat("Expanding contact pressure",color,f,.8)
    for j in range(2):
        r=.25+q*radius-j*.18
        if r<.12:continue
        o=torus_band("Pressure front",r,.035+.07*(1-q),loc[2]+j*.012,mat,steps=72);o.location.x=loc[0];o.location.y=loc[1]
    # Local burst of directional tapered fragments (not a second impact).
    spark=mat_flat("Hot fragments",tuple(min(1,c+.3) for c in color),f,2.)
    for i in range(13):
        a=i*2.399963;dist=(.17+q*1.5)*(.7+.3*sin(i*3.7)**2)
        p=Vector((loc[0]+dist*cos(a),loc[1]+dist*sin(a),.09+sin(pi*q)*(.2+.3*(i%3))))
        v=Vector((cos(a),sin(a),.3+.15*(i%3)))
        filament("Impact flying shard",[p-v*.18,p,p+v*.12],[.024,.020,.012][i%3],spark)
def blade(t):
    f=envelope(t);q=ease((t-.14)/.34);wake=ease((t-.45)/.47)
    angle=-2.60+3.1*q;span=.42+2.0*q;tilt=.48
    def point(u,v,layer=0):
        a=angle-span+span*u;r=1.80+.17*sin(pi*u)-(.09+ .37*sin(pi*u)**.7)*v
        x=r*cos(a);z=1.25+r*sin(a)*.82
        y=.38*sin(a*1.4)+.22*sin(pi*v)+layer*.055+tilt*(z-1.25)
        return (x,y,z)
    for j in range(3):
        mat=body_material("F01 transferred UV energy veil",f*(.86-j*.19)*(1-.6*wake),t+j*.06,outer=j>0)
        surface("Curved shearing energy skin",lambda u,v,j=j:point(u,v*.88+j*.21,j),mat,56,12)
    edge=mat_flat("Ivory leading edge",(1,.87,.52),f*(1-.64*wake),2.1)
    tapered("Tapered cutting lip",lambda u:point(u,.035),.027,edge,64)
    amber=mat_flat("Flowing inner vein",(1,.48,.07),f*.55,1.2)
    for j in range(3):
        tapered("Attached trailing ribbon",lambda u,j=j:point(.06+.88*u,.31+.19*j+.06*sin(10*u-t*13)),.012,amber,48)
    if t>.43:shockwave(t,(1,.43,.06),(.5,0,.07),1.6)
def dragon(t):
    f=envelope(t);q=ease((t-.12)/.34);wake=ease((t-.64)/.36)
    skin=lit_energy("Jade spectral scales",(.06,.73,.40),f,.68,.18)
    belly=lit_energy("Pale belly armor",(.35,.92,.53),f,.45,.32)
    core=mat_flat("Jade meridian glow",(.11,1,.61),f*.65,1.4)
    gold=lit_energy("Ivory horns and crest",(.86,.69,.20),f,.75,.38)
    eye=mat_flat("Luminous ivory eye",(1,.96,.60),f,3.0)
    mane=mat_flat("Translucent cyan mane",(.14,.95,.66),f*.6,1.2)
    def center(u):
        return Vector((-2.10+3.28*u+q*.65, .42*sin(u*8.6-t*7.2),.67+.77*u+.43*sin(u*8.2-t*6.8)))
    def basis(u):
        p=center(u);d=(center(min(1,u+.006))-center(max(0,u-.006))).normalized()
        a=d.cross(Vector((0,0,1))).normalized();b=a.cross(d).normalized()
        return p,d,a,b
    verts=[];faces=[];N=64;S=20
    for i in range(N+1):
        u=i/N;p,d,a,b=basis(u);r=.026+.22*sin(pi*.64*u)**.72
        for j in range(S):
            ang=j*2*pi/S;rr=r*(1+.035*sin(j*5+i*.7));verts.append(p+a*(rr*cos(ang))+b*(rr*.81*sin(ang)))
    for i in range(N):
        for j in range(S):
            a=i*S+j;b=i*S+(j+1)%S;faces.append((a,b,b+S,a+S))
    faces.append(tuple(range(S-1,-1,-1)));faces.append(tuple(N*S+j for j in range(S)))
    body=add_mesh("Continuous tapered serpentine body",verts,faces,skin)
    # Narrow scale plates actually follow the body stations; not planar decals.
    for i in range(8,61,4):
        u=i/N;p,d,a,b=basis(u);r=.026+.22*sin(pi*.64*u)**.72
        pts=[p+a*(r*1.014*cos(k*pi/12))+b*(r*.82*sin(k*pi/12))-d*.032*sin(k*pi/12) for k in range(13)]
        path_tube("Curved ventral scale seam",pts,[.007]*len(pts),belly,5)
        if i%8==0:
            tip=p+b*r*.82
            filament("Dorsal flowing crest",[tip,tip-d*.11+b*.10,tip-d*.24+b*.08],.041,mane)
    tapered("Spinal energy channel",lambda u:center(u)+basis(u)[3]*(.03+.18*sin(pi*.64*u)**.72),.018,core,64)
    p,d,a,b=basis(1)
    def hp(x,y,z):return p+d*x+a*y+b*z
    # Sculpted head rings define cheekbones, brow and long snout, with a
    # separate lower jaw and opening mouth; curved horns and whiskers.
    rings=[(-.13,.15,.13),(-.01,.245,.20),(.16,.22,.18),(.32,.148,.112),(.48,.11,.075),(.54,.08,.045)]
    vs=[];fs=[];n=16
    for x,w,h in rings:
        for j in range(n):
            k=j*2*pi/n;vs.append(hp(x,w*cos(k),h*sin(k)+.035))
    for i in range(len(rings)-1):
        for j in range(n):
            k=i*n+j;l=i*n+(j+1)%n;fs.append((k,l,l+n,k+n))
    fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple((len(rings)-1)*n+j for j in range(n)))
    add_mesh("Sculpted horned dragon head",vs,fs,skin)
    for sign in [-1,1]:
        def hps(x,y,z):return hp(x,sign*y,z)
        filament("Cheek ridge",[hps(-.05,.22,.06),hps(.13,.24,.065),hps(.33,.15,.045)],.043,belly)
        filament("Eye luminous slit",[hps(.10,.205,.115),hps(.19,.204,.105),hps(.24,.173,.088)],.025,eye)
        path_tube("Swept antler",[hps(.02,.14,.18),hps(-.11,.19,.32),hps(-.28,.23,.44),hps(-.43,.25,.41)],[.07,.046,.026,.003],gold)
        filament("Antler branch",[hps(-.20,.22,.38),hps(-.19,.33,.45),hps(-.28,.38,.52)],.032,gold)
        for j in range(3):
            tapered("Flowing head mane",lambda u,j=j:hps(.03-.47*u,.15+.15*sin(pi*u)+.025*j,.10+.12*j-.09*u+.04*sin(u*6-t*5)),.036,mane,22)
        tapered("Long spectral whisker",lambda u:hps(.40-.82*u,.12+.38*sin(pi*u),.03-.17*sin(pi*u)+.045*sin(u*8-t*9)),.019,core,38)
        filament("Sculpted lower jaw",[hps(.05,.12,-.1),hps(.25,.10,-.14-.07*q),hps(.49,.06,-.07-.08*q)],.067,belly)
        filament("Fang",[hps(.34,.12,-.045),hps(.32,.11,-.135)],.024,gold)
    shockwave(t,(.10,.92,.50),(.6,0,.06),1.5)
def lightning(t):
    f=envelope(t);q=ease((t-.12)/.26);strike=pulse(t,.47,.19)
    core=mat_flat("White ionized leader",(.84,.91,1),f,3.6)
    shell=mat_flat("Electric blue corona",(.18,.34,1),f*.32,1.8)
    outer=mat_flat("Violet streamer",(.32,.15,1),f*.48,1.4)
    N=16;points=[]
    for i in range(N+1):
        u=i/N;offset=sin(i*4.12)*.25*sin(pi*u)+sin(i*1.73+t*18)*.10
        points.append(Vector((offset+.12*(1-u),.13*cos(i*2.4+t*9),3.5*(1-u)+.08)))
    # Partial leader advances as one joined polyline, with fixed branching topology.
    length=max(1.02,q*N);j=min(N-1,int(length));frac=length-j
    pts=points[:j+1]+[points[j].lerp(points[j+1],frac)]
    if (pts[-1]-pts[-2]).length<.0001:pts.pop()
    for width,mat in [(.065,shell),(.021,core)]:path_tube("Continuous lightning leader",pts,[width*(1-.38*i/(len(pts)-1)) for i in range(len(pts))],mat,10)
    for i in [3,5,8,11,13]:
        if i>=len(pts)-1:continue
        p=pts[i];sgn=-1 if i%2 else 1
        branch=[p]+[p+Vector((sgn*(k*.16+.07*sin(i+k*3+t*9)),.08*sin(k*2+i),-k*.14)) for k in range(1,6)]
        for w,mat in [(.027,shell),(.009,core)]:filament("Connected lateral branch",branch,w,mat)
        p2=branch[2];filament("Branch streamer",[p2,p2+Vector((sgn*.18,.08,-.13)),p2+Vector((sgn*.34,.11,-.17))],.009,outer)
    if q>.85:
        for i in range(7):
            a=i*2*pi/7;filament("Ground ionized channel",[Vector((0,0,.12)),Vector((.38*cos(a),.38*sin(a),.09)),Vector((.72*cos(a+.13),.72*sin(a+.13),.045))],.018,core)
    shockwave(t,(.24,.43,1),(0,0,.05),1.6)
def strategy(t):
    f=envelope(t);q=ease(t/.28);rotation=t*.64;lift=.48+q*.35
    amber=mat_flat("Gold inscription emission",(1,.64,.12),f*.88,1.65)
    pale=mat_flat("Ivory sigil core",(1,.94,.55),f,2.2)
    violet=mat_flat("Violet astral channels",(.34,.20,1),f*.55,1.15)
    metal=lit_energy("Raised gold seal",(.85,.44,.055),f,.5,.55)
    for j in range(3):
        r=(.93+j*.27)*(.65+.35*q)
        torus_band("Engraved concentric ground band",r,.07+j*.008,.045+j*.006,amber)
        ring("Inner fine etched edge",r-.065,.058,.010,pale,n=72)
    r=1.35*(.65+.35*q)
    for i in range(8):
        a=i*2*pi/8+rotation
        # Actual bars with 3D thickness using source mesh tube; correct
        # eight distinct three-line trigram masks; no invented written rune.
        mask=[7,3,5,1,6,2,4,0][i]
        for bit in range(3):
            v=r-.23+bit*.085
            for start,end in ([(-.11,.11)] if mask&(1<<bit) else [(-.11,-.027),(.027,.11)]):
                pts=[Vector((v*cos(a)-u*sin(a),v*sin(a)+u*cos(a),.08)) for u in [start,end]]
                path_tube("Trigram inscription raised stroke",pts,[.018,.018],pale,6)
        ring("Directional opening",r+.11,.08,.019,amber,a-.21,a+.21,16)
        x,y=r*cos(a),r*sin(a)
        tapered("Inward flowing astral channel",lambda u,x=x,y=y:(x*(1-u),y*(1-u),.08+lift*sin(u*pi/2)+.14*sin(pi*u)),.015,violet,30)
    for j in range(2):
        ang=rotation+j*pi/4;pts=[Vector((r*.72*cos(ang+i*pi/2),r*.72*sin(ang+i*pi/2),.08)) for i in range(5)]
        path_tube("Nested square formation",pts,[.014]*len(pts),amber,6)
    # A faceted floating seal, actual emissive gold material and bevel-like edges.
    c=Vector((0,0,lift));rot=rotation*1.6
    vs=[c+Vector((.25*cos(rot+i*pi/2),.25*sin(rot+i*pi/2),0)) for i in range(4)]+[c+Vector((0,0,.34)),c-Vector((0,0,.24))]
    fs=[(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)]
    o=add_mesh("Raised rotating formation crystal",vs,fs,metal)
    for poly in o.data.polygons:poly.use_smooth=False
    for i in range(4):
        path_tube("Illuminated crystal crest",[vs[4],vs[i],vs[5]],[.013,.013,.013],pale,8)
    for j in range(2):ring("Hovering rotating seal rail",.38+j*.08,lift-.06+j*.12,.012,violet,rotation+j*.7,rotation+4.3+j*.7,44)
    shockwave(t,(1,.66,.13),(0,0,.04),1.5)
def render(profile,out):
    global bpy,Vector,sc
    import bpy
    from mathutils import Vector
    out.mkdir(parents=True,exist_ok=True)
    raw=out/'raw';raw.mkdir(exist_ok=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=8
    sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.16
    sc.cycles.use_denoising=False;sc.cycles.transparent_max_bounces=12
    sc.render.threads_mode='FIXED';sc.render.threads=4
    sc.render.resolution_x=RAW;sc.render.resolution_y=RAW;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.color_depth='8'
    sc.render.film_transparent=True;sc.render.fps=FPS;sc.view_settings.view_transform='Standard'
    sc.world.color=(.06,.06,.06)
    cam=bpy.data.cameras.new("Master ortho camera");cam.type='ORTHO';cam.ortho_scale=6.65
    o=bpy.data.objects.new("Master ortho camera",cam);sc.collection.objects.link(o)
    center=Vector((0,0,1.16 if profile!='strategy' else .62));o.location=center+Vector((0,-8,4.87))
    o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler();sc.camera=o
    def light(name,loc,color,energy,size):
        d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
        a=bpy.data.objects.new(name,d);sc.collection.objects.link(a);a.location=loc
        a.rotation_euler=(Vector((0,0,1))-a.location).to_track_quat('-Z','Y').to_euler()
    light('Soft gold key',(2,-4,5),(1,.84,.62),520,4)
    light('Cool rim',(-3,2,4),(.33,.65,1),430,3)
    light('Neutral fill',(0,-1,5),(.8,.95,1),180,3)
    static=set(bpy.data.objects)
    fn={"blade":blade,"dragon":dragon,"lightning":lightning,"strategy":strategy}[profile]
    for i in range(COUNT):
        for obj in list(bpy.data.objects):
            if obj not in static:bpy.data.objects.remove(obj,do_unlink=True)
        for mesh in list(bpy.data.meshes):
            if mesh.users==0:bpy.data.meshes.remove(mesh)
        for mat in list(bpy.data.materials):
            if mat.users==0:bpy.data.materials.remove(mat)
        t=i/FPS;sc.frame_set(i+1);fn(t)
        if i==32:
            bpy.ops.wm.save_as_mainfile(filepath=str(out/(profile+"-contact.blend")))
        sc.render.filepath=str(raw/("%03d.png"%i));bpy.ops.render.render(write_still=True)
        print("CRAFT_FRAME",profile,i,flush=True)
    (out/'render.json').write_text(json.dumps({"profile":profile,"engine":sc.render.engine,"blender":bpy.app.version_string,"frames":COUNT,"fps":FPS,"rawResolution":RAW,"tmbSource":TMB_PIN,"baseline":BASELINE,"blendScope":"editable contact frame; full sequence reproducible by source"},indent=2))
def pack(profile,out):
    from PIL import Image, ImageChops, ImageFilter
    atlas=Image.new("RGBA",(CELL*8,CELL*8));glow_atlas=Image.new("RGBA",atlas.size)
    rgb={"blade":(255,170,47),"dragon":(55,240,150),"lightning":(114,150,255),"strategy":(255,186,73)}[profile]
    frame_records=[]
    for i in range(COUNT):
        path=out/'raw'/("%03d.png"%i)
        raw=Image.open(path).convert("RGBA").resize((CELL,CELL),Image.Resampling.LANCZOS)
        # Optical glow is derived solely from actual render luminance & alpha.
        # Raw Blender pixels are retained, and this is NOT a physical emit pass.
        lum=ImageChops.multiply(raw.convert("L"),raw.getchannel("A"))
        broad=lum.filter(ImageFilter.GaussianBlur(8)).point(lambda p:round(p*.38))
        narrow=lum.filter(ImageFilter.GaussianBlur(2.4)).point(lambda p:round(p*.40))
        glow=Image.new("RGBA",raw.size,rgb+(0,));glow.putalpha(ImageChops.add(broad,narrow))
        final=Image.alpha_composite(glow,raw);xy=(i%8*CELL,i//8*CELL)
        atlas.paste(final,xy);glow_atlas.paste(glow,xy)
        b=final.getchannel("A").point(lambda p:255 if p>16 else 0).getbbox()
        frame_records.append({"index":i,"rawSha256":sha(path),"alphaBounds":b,"touchesEdge":bool(b and (b[0]==0 or b[1]==0 or b[2]==CELL or b[3]==CELL))})
    assert any(r["alphaBounds"] for r in frame_records)
    a=out/("MASTER-"+profile+".png");g=out/("OPTICAL-GLOW-"+profile+".png")
    atlas.save(a);glow_atlas.save(g)
    record=json.loads((out/'render.json').read_text());record.update({"cell":CELL,"columns":8,"rows":8,"atlas":a.name,"sha256":sha(a),"opticalGlow":g.name,"glowSha256":sha(g),"rawFrames":frame_records,"clippedCells":sum(r["touchesEdge"] for r in frame_records),"blendSha256":sha(out/(profile+"-contact.blend"))})
    (out/'manifest.json').write_text(json.dumps(record,indent=2))
def delivery(root):
    from PIL import Image,ImageDraw,ImageFont
    import imageio_ffmpeg
    records=[];atlases={}
    for p in PROFILES:
        r=json.loads((root/p/'manifest.json').read_text());assert r["frames"]==COUNT
        assert sha(root/p/r['atlas'])==r['sha256']
        records.append(r);atlases[p]=Image.open(root/p/r['atlas']).convert('RGBA')
    def frame(p,i):
        a=atlases[p];x,y=i%8*CELL,i//8*CELL;return a.crop((x,y,x+CELL,y+CELL))
    try:
        big=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",24);small=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",16)
    except OSError:big=small=ImageFont.load_default()
    def board(i):
        im=Image.new('RGB',(1280,720),'#141c24');d=ImageDraw.Draw(im)
        d.text((24,15),"NGOA LONG / PROFESSIONAL CRAFT R3 — BLENDER",font=big,fill='#ead2a9')
        d.text((24,48),"True 3D meshes and emission · 60 FPS · offline master, no gameplay",font=small,fill='#bac9cf')
        for j,p in enumerate(PROFILES):
            x=16+j%2*632;y=77+j//2*315
            d.rounded_rectangle((x,y,x+616,y+302),radius=10,fill='#203039')
            d.text((x+16,y+10),p.upper(),font=big,fill='#ead2a9')
            if i<COUNT:
                f=frame(p,i).resize((296,296),Image.Resampling.LANCZOS);im.paste(f,(x+160,y+3),f)
            d.text((x+16,y+278),("FRAME %02d / 60"%(i+1)) if i<COUNT else "REST",font=small,fill='#a9bec8')
        return im
    board(32).save(root/'CRAFT-R3-contact.png')
    board(22).save(root/'CRAFT-R3-release.png')
    video=root/'CRAFT-R3-60fps.mp4'
    exe=shutil.which('ffmpeg') or imageio_ffmpeg.get_ffmpeg_exe()
    proc=subprocess.Popen([exe,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','60','-i','-','-c:v','libx264','-threads','2','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],stdin=subprocess.PIPE)
    for j in range(3):
        for i in range(84):proc.stdin.write(board(i).tobytes())
    proc.stdin.close();assert proc.wait()==0
    src=root/'nl_vfx_craft_r3.py';shutil.copyfile(__file__,src)
    (root/'manifest.json').write_text(json.dumps({"revision":"CRAFT-R3","baseline":BASELINE,"tmbSource":TMB_PIN,"sourceSha256":sha(src),"renderedFrames":COUNT*len(PROFILES),"fps":FPS,"video":video.name,"videoSha256":sha(video),"masters":records,"integration":"OFFLINE_PENDING_ART_ACCEPTANCE","gameplay":False},indent=2))
    print("CRAFT_R3_DELIVERY",len(records),COUNT*len(records),sha(video),flush=True)
if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
    if args[0]=="render":render(args[1],Path(args[2]))
    elif args[0]=="pack":pack(args[1],Path(args[2]))
    elif args[0]=="delivery":delivery(Path(args[1]))
    else:raise ValueError(args)
