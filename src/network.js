import * as T from 'three';

// The six points correspond to real service descriptions, never customer sites.
export function network() {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(42,1,.1,30);
    camera.position.z=9;
    const nodes=new T.Group();
    scene.add(nodes);
    const globe = new T.LineSegments(
        new T.WireframeGeometry(new T.IcosahedronGeometry(1.32,2)),
        new T.LineBasicMaterial({color:0x00b4ff,opacity:.36,transparent:true})
    );
    const shield=new T.Mesh(new T.SphereGeometry(1.57,48,32),new T.ShaderMaterial({
        uniforms:{time:{value:0}},
        vertexShader:`
            varying vec3 n;
            varying vec3 p;
            void main(){
                n=normalize(normalMatrix*normal);
                p=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader:`
            varying vec3 n;
            varying vec3 p;
            uniform float time;
            void main(){
                float edge=pow(1.-abs(n.z),2.);
                float scan=exp(-65.*abs(p.y-1.6*sin(time)));
                gl_FragColor=vec4(.025,.88,1.,.04+edge*.8+.45*scan);
            }`,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }));
    scene.add(globe,shield);
    const items=[...document.querySelectorAll('#it details[name=service]')];
    const points=items.map((item,i)=>{
        const a=i*Math.PI/3;
        const position=new T.Vector3(2.48*Math.sin(a),2.48*Math.cos(a),.7*Math.cos(2*a));
        const orb=new T.Mesh(new T.SphereGeometry(.12,16,12),new T.MeshBasicMaterial());
        orb.position.copy(position);
        const packet=orb.clone();
        packet.scale.setScalar(.32);
        const wire=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),position]),
            new T.LineBasicMaterial({color:0x237ca1}));
        nodes.add(orb,packet,wire);
        return {orb,packet,item};
    });
    const ray=new T.Raycaster();
    function select(event){
        const r=event.currentTarget.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height),camera);
        const match=points.find(({orb})=>ray.ray.distanceToPoint(orb.getWorldPosition(new T.Vector3()))<.34);
        if (match) {
            match.item.open=true;
            match.item.querySelector('summary').focus({preventScroll:true});
            match.item.scrollIntoView({block:'nearest'});
        }
    }
    function draw(renderer,t,x,y){
        const chosen=items.findIndex(el=>el.open);
        shield.visible=chosen===0;
        shield.material.uniforms.time.value=t;
        globe.rotation.y=t*(chosen === 2 ? .4 : .13);
        globe.rotation.x=.35;
        nodes.rotation.set(.25*Math.cos(t*.36)+y*.4,x*.5+.2*Math.sin(t*.6),.12*Math.sin(t*.18));
        points.forEach(({orb,packet,item},i)=>{
            orb.material.color.setHex(item.open?0xbb99ff:0x00f0ff);
            orb.scale.setScalar(item.open?1.65:1);
            packet.position.copy(orb.position).multiplyScalar((t*.42+i/6)%1);
        });
        renderer.render(scene,camera);
    }
    return {scene,select,draw};
}
