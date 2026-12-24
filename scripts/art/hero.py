import sys, math, random, time, bpy
from mathutils import Matrix, Vector
import relic as R
def scene(mode,w,h,samples,out):
    R.reset()
    # kind, tier, x, y (depth), roll, yaw, scale
    if mode=='wide':
        row=[('sword','legend',2.9,0,-16,16,.96),('shield','collector',.2,4.6,-6,22,.92),('daggers','epic',6.3,4.8,6,-12,.95),('staff','special',3.2,11,14,10,1.0),('bow','elite',-1.6,11.5,-12,10,.95)]
    else:
        row=[('sword','legend',0,0,-16,18,1.0),('shield','collector',-2.75,5.2,-6,26,.8),('daggers','epic',2.75,5.8,6,-14,.86),('staff','special',-1.5,12.5,14,10,1.0),('bow','elite',2.0,13.5,-12,10,1.0)]
    for kind,tier,x,y,roll,yaw,sc in row:
        M,c,t,l,b=R.materials(tier); before=set(bpy.data.objects); R.RELICS[kind](M)
        root=bpy.data.objects.new('root',None); bpy.context.scene.collection.objects.link(root)
        for o in set(bpy.data.objects)-before-{root}:
            if o.parent is None: o.parent=root
        (cx,cy,cz),half,_,_=R.FIT[kind]; z=3.55
        root.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(roll),4,'Y')@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Scale(sc,4)@Matrix.Translation((-cx,-cy,-cz))
        k=1 if y==0 else 1.25
        R.area((x-3.0,y-3.6,z+4.6),(x,y,z+.2),.9,1200*k,(1,.97,.93),4.5)
        R.area((x+3.4,y+.4,z+.8),(x,y,z),.45,900*k,l,6)
        R.area((x-3.4,y+1.4,z-.4),(x,y,z),.4,800*k,(.72,.84,1),6)
        R.area((x,y+2.6,z+.3),(x,y,z),2.0,300*k,l,3)
    rnd=random.Random(4); M,*_=R.materials('legend')
    for i in range(16): R.shard('s',(row[0][2]+rnd.uniform(-2.6,2.6),rnd.uniform(-2.5,2.5),rnd.uniform(.4,6.8)),rnd.uniform(.04,.14),M['crystal'],rnd)
    floor=R.mat('floor',Base_Color=(.008,.009,.012),Roughness=.09,Metallic=0.0,Specular_IOR_Level=.9)
    R.add('floor',[(-60,-30,0),(60,-30,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],floor)
    wall=R.mat('hall',Base_Color=(.030,.033,.044),Roughness=.8)
    R.add('wall',[(-60,26,0),(60,26,0),(60,26,40),(-60,26,40)],[(0,1,2,3)],wall)
    gx=row[0][2]
    set_lights=[o for o in bpy.data.objects if o.type=='LIGHT']
    only=bpy.data.collections.new('relics')
    for o in bpy.data.objects:
        if o.type=='MESH' and o.name.split('.')[0] not in ('floor','wall'): only.objects.link(o)
    for o in set_lights: o.light_linking.receiver_collection=only
    R.area((gx,18,9),(gx,26,6.5),7,1500,(.30,.42,1),5); R.area((gx+7,17,3),(gx+8,26,4),4,420,(.75,.35,1),4); R.area((gx-9,17,3),(gx-9,26,4),4,300,(1,.42,.25),4)
    wd=bpy.data.worlds.new('w'); bpy.context.scene.world=wd; wd.use_nodes=True; bg=next(n for n in wd.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.010,.012,.020,1); bg.inputs[1].default_value=.4
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.scene.collection.objects.link(co); bpy.context.scene.camera=co
    cam.sensor_fit='VERTICAL'; cam.sensor_height=24
    if mode=='wide': cam.lens=46; co.location=(-1.3,-16.4,3.0); tgt=Vector((-1.05,0,3.2))
    else: cam.lens=44; co.location=(.25,-18.5,2.9); tgt=Vector((0,0,2.0))
    co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
    cam.dof.use_dof=True; cam.dof.focus_distance=(Vector((row[0][2],0,3.5))-co.location).length; cam.dof.aperture_fstop=.42
    R.settings(w,h,samples,out); t=time.time(); bpy.ops.render.render(write_still=True); print('RENDERED',out,round(time.time()-t,1),flush=True)
for j in sys.argv[1:]:
    m,w,h,s,o=j.split(','); scene(m,int(w),int(h),int(s),o)
