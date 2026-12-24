import bpy, sys, math, random, time
from mathutils import Vector, Matrix
def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c)
TIERS={ # crystal, trim metal, light, backdrop
 'legend':('#ffb21a','#ffc65c','#ffb347','#7a3d06'),
 'collector':('#ff2a1f','#e8a07a','#ff4a35','#6e0d0a'),
 'epic':('#e23dff','#f0b6e6','#d95bff','#470a63'),
 'special':('#1f7bff','#a9cfff','#3f92ff','#06286e'),
 'elite':('#0fd98a','#a8e8c8','#2fe0a0','#044a36'),
 'other':('#9fb0c6','#c9d1db','#b9cbe6','#1c2430'),
}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    for key,v in k.items():
        key=key.replace('_',' ')
        s=b.inputs.get(key)
        if s is None: raise KeyError(key+' '+str([i.name for i in b.inputs]))
        s.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 else v
    return m
def add(name,verts,faces,m,bevel=0,smooth=False,seg=2):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.validate(); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    import bmesh
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(25); b.harden_normals=False
    return o
def loft(name,rings,m,**k):
    n=len(rings[0]); v=[p for r in rings for p in r]; f=[]
    for i in range(len(rings)-1):
        for j in range(n):
            a=i*n+j; b=i*n+(j+1)%n; f.append((a,b,b+n,a+n))
    f.append(tuple(range(n))[::-1]); f.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    return add(name,v,f,m,**k)
def extrude(name,pts,depth,m,**k):
    return loft(name,[[(x,-depth/2,z) for x,z in pts],[(x,depth/2,z) for x,z in pts]],m,**k)
def mirror(pts): return pts+[(-x,z) for x,z in reversed(pts)]
def blade(name,secs,m,**k):
    # secs: (z, halfwidth, halfdepth, ridge ratio): hex section with a flat raised core
    rings=[[( -w,0,z),(-w*r,-d,z),(w*r,-d,z),(w,0,z),(w*r,d,z),(-w*r,d,z)] for z,w,d,r in secs]
    return loft(name,rings,m,**k)
def gem(name,loc,size,m,h=1.5,n=8,rot=0):
    r=lambda rad,z:[(loc[0]+rad*math.cos(rot+2*math.pi*i/n),loc[1]+rad*math.sin(rot+2*math.pi*i/n),loc[2]+z) for i in range(n)]
    return loft(name,[r(size*.02,-size*h),r(size*.72,-size*.45),r(size,0),r(size*.72,size*.45),r(size*.02,size*h)],m,bevel=size*.03)
def shard(name,loc,s,m,rnd):
    n=5; rings=[]
    for z,rad in ((-1.3,.05),(-.5,.42),(.35,.5),(1.4,.04)):
        rings.append([(rad*math.cos(2*math.pi*i/n+rnd.random()*.3),rad*math.sin(2*math.pi*i/n+rnd.random()*.3),z) for i in range(n)])
    o=loft(name,rings,m,bevel=.02); o.scale=(s,s,s); o.location=loc; o.rotation_euler=(rnd.random()*6,rnd.random()*6,rnd.random()*6); return o
def cyl(name,z0,z1,r0,r1,m,n=40,loc=(0,0),smooth=True):
    ring=lambda r,z:[(loc[0]+r*math.cos(2*math.pi*i/n),loc[1]+r*math.sin(2*math.pi*i/n),z) for i in range(n)]
    return loft(name,[ring(r0,z0),ring(r1,z1)],m,smooth=False,bevel=.012)
def torus(z,R,r,m,loc=(0,0)):
    bpy.ops.mesh.primitive_torus_add(location=(loc[0],loc[1],z),major_radius=R,minor_radius=r,major_segments=48,minor_segments=14)
    o=bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    return o
def grip(z0,z1,r,M):
    cyl('grip',z0,z1,r,r*.92,M['leather'])
    n=int((z1-z0)/.085)
    for i in range(n+1): torus(z0+(z1-z0)*i/n,r*.97,.022,M['dark'])
# ---- relics, all centred near the origin, about 5 units tall
def sword(M):
    blade('blade',[(-.55,.30,.11,.42),(-.2,.36,.12,.42),(.6,.30,.105,.4),(1.9,.27,.09,.38),(2.5,.25,.075,.35),(3.15,.005,.004,.3)],M['crystal'],bevel=.012)
    blade('core',[(-.5,.055,.135,.6),(2.2,.045,.10,.6),(2.5,.004,.09,.6)],M['trim'],bevel=.006)
    wing=[(.0,-.34),(.34,-.42),(.62,-.30),(1.18,.22),(.98,.10),(.80,.06),(.98,.42),(.70,.10),(.46,-.02),(.44,.22),(.30,.02),(.0,.10)]
    for s in (1,-1): extrude('wing',[(x*s,z-.45) for x,z in wing],.20,M['trim'],bevel=.03,seg=3)
    extrude('plate',mirror([(0,-.98),(.20,-.72),(.26,-.45),(.12,-.12),(0,.12)][::-1])[::1],.34,M['dark'],bevel=.03,seg=3)
    for y in (-.2,.2): gem('eye',(0,y,-.5),.15,M['glow'],h=1.25)
    grip(-2.0,-.95,.105,M); torus(-.95,.13,.04,M['trim']); torus(-2.0,.13,.045,M['trim'])
    gem('pommel',(0,0,-2.32),.21,M['crystal'],h=1.45)
def dagger_one(M,ox,tilt,oy=0):
    before=set(bpy.data.objects)
    blade('blade',[(-.2,.20,.085,.4),(.1,.30,.09,.4),(.55,.22,.08,.4),(1.0,.27,.075,.36),(1.7,.20,.06,.34),(2.4,.004,.004,.3)],M['crystal'],bevel=.01)
    blade('core',[(-.2,.04,.105,.6),(1.6,.03,.07,.6),(1.8,.003,.065,.6)],M['trim'],bevel=.005)
    hook=[(0,-.30),(.26,-.34),(.58,-.05),(.72,.46),(.50,.18),(.30,.02),(0,.06)]
    for s in (1,-1): extrude('guard',[(x*s,z-.1) for x,z in hook],.17,M['trim'],bevel=.025,seg=3)
    for y in (-.13,.13): gem('eye',(0,y,-.2),.11,M['glow'],h=1.2)
    grip(-1.25,-.38,.085,M); torus(-.38,.105,.03,M['trim'])
    bpy.ops.mesh.primitive_torus_add(location=(0,0,-1.5),rotation=(math.pi/2,0,0),major_radius=.17,minor_radius=.045,major_segments=48,minor_segments=14); r=bpy.context.object; r.data.materials.append(M['trim'])
    for p in r.data.polygons: p.use_smooth=True
    new=[o for o in bpy.data.objects if o not in before]
    T=Matrix.Translation((ox,oy,-.35))@Matrix.Rotation(tilt,4,'Y')
    for o in new: o.matrix_world=T@o.matrix_basis
def daggers(M):
    dagger_one(M,-.55,math.radians(-24),-.22); dagger_one(M,.55,math.radians(24),.22)
def shield(M):
    out=[(0,-2.1),(.62,-1.55),(1.28,-.6),(1.42,.55),(1.22,1.45),(.72,1.28),(.28,1.62),(0,1.95)]
    def layer(s,y0,y1,m,b,cz=0): 
        p=mirror([(x*s,(z-cz)*s+cz) for x,z in out][0:-1]+[(0,(out[-1][1]-cz)*s+cz)])
        q=[]; [q.append(a) for a in p if a not in q]
        loft('sh',[[(x,y0+abs(x)*.22,z) for x,z in q],[(x,y1+abs(x)*.22,z) for x,z in q]],m,bevel=b,seg=3)
    layer(1.0,.10,-.10,M['trim'],.04); layer(.90,-.06,-.17,M['dark'],.03); layer(.74,-.14,-.27,M['crystal'],.05)
    rib=[(0,-1.72),(.10,-.6),(.16,.2),(.08,1.1),(0,1.62)]
    q=[]; [q.append(a) for a in mirror(rib) if a not in q]
    loft('rib',[[(x,-.2,z) for x,z in q],[(x*.4,-.42,z) for x,z in q]],M['trim'],bevel=.012)
    for s in (1,-1):
        extrude('bar',[(s*x,z) for x,z in [(.05,.28),(1.12,.72),(1.2,.95),(.05,.52)]],.12,M['trim'],bevel=.02).location=(0,-.18,0)
    bpy.ops.mesh.primitive_torus_add(location=(0,-.33,.32),rotation=(math.pi/2,0,0),major_radius=.36,minor_radius=.06,major_segments=64,minor_segments=16); r=bpy.context.object; r.data.materials.append(M['trim'])
    for p in r.data.polygons: p.use_smooth=True
    g=gem('boss',(0,0,0),.29,M['glow'],h=.8,n=8); g.rotation_euler=(math.pi/2,0,0); g.location=(0,-.36,.32)
def staff(M):
    grip(-2.9,-1.7,.075,M); cyl('shaft',-1.7,.55,.062,.075,M['dark']); 
    for z in (-1.7,-.55,.5): torus(z,.095,.035,M['trim'])
    gem('foot',(0,0,-3.05),.13,M['trim'],h=1.6)
    claw=[(.05,.35),(.30,.55),(.72,1.02),(.80,1.62),(.52,2.22),(.60,1.60),(.46,1.16),(.18,.86),(.05,.80)]
    for a in range(4):
        o=extrude('claw',claw,.12,M['trim'],bevel=.022,seg=3); o.rotation_euler=(0,0,math.pi/4+a*math.pi/2)
    g=gem('orb',(0,0,1.45),.42,M['crystal'],h=1.75,n=6)
    gem('heart',(0,0,1.45),.15,M['glow'],h=1.8,n=6)
def bow(M):
    import mathutils
    pts=[]; N=26
    for i in range(N+1):
        t=-1+2*i/N; z=t*2.35; x=.95*(1-abs(t)**1.7)-.12+.42*max(0,abs(t)-.82)*-1*4
        pts.append((x,z,.17*(1-abs(t)**3)+.045))
    rings=[]
    for i,(x,z,w) in enumerate(pts):
        a=pts[max(i-1,0)]; b=pts[min(i+1,N)]; d=mathutils.Vector((b[0]-a[0],b[1]-a[1])).normalized(); n=(-d[1],d[0])
        rings.append([(x+n[0]*w,0,z+n[1]*w),(x,-.10*(w/.17)**.5,z),(x-n[0]*w,0,z-n[1]*w),(x,.10*(w/.17)**.5,z)])
    loft('limb',rings,M['crystal'],bevel=.012)
    for s in (1,-1):
        p=[(1.0,.18),(1.12,.55),(1.02,1.25),(.70,1.72),(.92,1.20),(.94,.62),(.78,.30)]
        extrude('wing',[(x,z*s) for x,z in p],.17,M['trim'],bevel=.02,seg=3); torus(.42*s,.15,.04,M['trim'],loc=(.80,0))
    cyl('hold',-.42,.42,.115,.115,M['leather'],loc=(.83,0))
    for i in range(9): torus(-.36+i*.09,.115,.02,M['dark'],loc=(.83,0))
    x0,z0=pts[1][0],pts[1][1]; 
    cyl('string',z0,-z0,.011,.011,M['glow'],n=10,loc=(x0,0))
    # arrow
    before=set(bpy.data.objects)
    cyl('arrow',-1.6,1.25,.022,.022,M['dark'],n=16); blade('head',[(1.2,.05,.05,.5),(1.32,.17,.05,.4),(1.95,.003,.003,.3)],M['glow'],bevel=.006)
    for k in range(3):
        f=extrude('fl',[(0,-1.55),(.16,-1.62),(.16,-1.25),(0,-1.08)],.012,M['trim']); f.rotation_euler=(0,0,k*2.094)
    for o in [o for o in bpy.data.objects if o not in before]: o.matrix_world=Matrix.Translation((.35,-.16,.0))@Matrix.Rotation(math.pi/2,4,'Y')@o.matrix_basis
RELICS=dict(sword=sword,daggers=daggers,shield=shield,staff=staff,bow=bow)
FIT=dict(sword=((0,0,-.42),3.0,-32,18),daggers=((0,0,-.05),2.45,8,14),shield=((0,0,0),2.25,-8,24),staff=((0,0,.35),3.0,30,20),bow=((-.35,0,0),2.7,-24,16))
def backdrop(l,y=15):
    # a gallery wall of dark vertical fins, washed by one light from above
    fin=mat('fin',Base_Color=(.030,.031,.038),Metallic=.2,Roughness=.6)
    for i in range(-16,17):
        x=i*1.9+.6; add('fin',[(x-.72,y,-14),(x,y-.38,-14),(x+.72,y,-14),(x-.72,y,14),(x,y-.38,14),(x+.72,y,14)],[(0,1,4,3),(1,2,5,4)],fin)
    add('wall',[(-30,y+.02,-14),(30,y+.02,-14),(30,y+.02,14),(-30,y+.02,14)],[(0,1,2,3)],fin)
    area((1.5,y-5,7.5),(.2,y,.4),2.4,1500,l,2)
    area((-7,y-5,-6),(-2,y,-1),2.4,200,(.5,.64,1),2)
def area(loc,target,size,energy,color,sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=energy; d.color=color; d.size=size
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('a',d); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def materials(tier):
    c,t,l,b=[hexc(x) for x in TIERS[tier]]
    M=dict(
     crystal=mat('crystal',Base_Color=tuple(.25+.75*x if tier=='other' else x for x in c),Transmission_Weight=1.0,IOR=1.7,Roughness=.02,Emission_Color=c,Emission_Strength=.07 if tier!='other' else .02,Coat_Weight=1.0,Coat_Roughness=.01),
     trim=mat('trim',Base_Color=t,Metallic=1.0,Roughness=.16),
     dark=mat('dark',Base_Color=(.02,.021,.026),Metallic=1.0,Roughness=.3),
     leather=mat('leather',Base_Color=(.012,.011,.012),Roughness=.55),
     glow=mat('glow',Base_Color=c,Emission_Color=c,Emission_Strength=9 if tier!='other' else 5,Roughness=.1))
    return M,c,t,l,b
def settings(w,h,samples,out):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True
    s.cycles.max_bounces=10; s.cycles.transmission_bounces=10; s.cycles.glossy_bounces=5; s.cycles.caustics_refractive=False; s.cycles.caustics_reflective=False
    s.cycles.sample_clamp_indirect=6; s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=out; s.render.image_settings.file_format='PNG'
    s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - High Contrast'
    except Exception: pass
    s.render.threads_mode='FIXED'; s.render.threads=4
def render_relic(kind,tier,w,h,samples,out,seed=1):
    reset(); M,c,t,l,b=materials(tier); RELICS[kind](M)
    objs=[o for o in bpy.data.objects if o.type=='MESH']; (cx,cy,cz),half,roll,yaw=FIT[kind]
    root=bpy.data.objects.new('root',None); bpy.context.scene.collection.objects.link(root)
    for o in objs:
        if o.parent is None: o.parent=root
    R=Matrix.Rotation(math.radians(roll),4,'Y')@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Translation((-cx,-cy,-cz)); root.matrix_world=R
    rnd=random.Random(seed*7+len(kind))
    for i in range(9):
        a=rnd.random()*6.28; r=1.6+rnd.random()*1.6
        shard('s',(r*math.cos(a)*.95,rnd.uniform(-2.2,2.4),r*math.sin(a)*1.15),rnd.uniform(.05,.17),M['crystal'],rnd)
    backdrop(l)
    white=(1,.97,.93); cool=(.72,.84,1)
    area((-3.4,-4.2,5.2),(0,0,.2),.9,1500,white,5)      # key strip
    area((4.4,-.6,1.2),(0,0,0),.45,1300,l,7)             # coloured rim
    area((-4.2,1.4,-.6),(0,0,0),.4,1300,cool,7)          # cool rim
    area((0,3.4,.4),(0,0,.1),2.4,330,l,3.4)              # backlight the crystal refracts
    area((1.6,-6.5,-4.8),(0,0,0),2.2,130,l)
    area((3.2,-6.5,3.5),(0,0,0),1.1,160,white,4)
    wd=bpy.data.worlds.new('w'); bpy.context.scene.world=wd; wd.use_nodes=True; bg=next(n for n in wd.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.012,.014,.022,1); bg.inputs[1].default_value=.4
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.scene.collection.objects.link(co); bpy.context.scene.camera=co
    cam.lens=85; cam.sensor_fit='VERTICAL'; cam.sensor_height=24; dist=half*1.08*85/12; co.location=(0,-dist,0); co.rotation_euler=(math.radians(90),0,0)
    cam.dof.use_dof=True; cam.dof.focus_distance=dist-.1; cam.dof.aperture_fstop=.22
    settings(w,h,samples,out); t0=time.time(); bpy.ops.render.render(write_still=True); print('RENDERED',out,round(time.time()-t0,1),'s',flush=True)
if __name__=='__main__':
    for job in sys.argv[1:]:
        kind,tier,w,h,s,out=job.split(','); render_relic(kind,tier,int(w),int(h),int(s),out)
