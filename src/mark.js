import * as T from 'three';

// Coordinates match the original 560 x 720 mark. Native SVG links stay on top.
export function productMark(model, golf, hockey) {
    const group = new T.Group();
    const teal = new T.MeshStandardMaterial({color:0x00b3b3,metalness:.55,roughness:.27});
    const steel = new T.MeshStandardMaterial({color:0x60758a,metalness:.87,roughness:.28});
    const light = new T.MeshBasicMaterial({color:0x00eaf3,toneMapped:false});
    const nodes = [];
    const blips = [];
    const hub = new T.Group();
    hub.position.x=180;
    model.rotation.set(Math.PI/2,0,Math.PI,'ZXY');
    model.scale.setScalar(22);
    hub.add(model);
    group.add(hub);
    for (const [i,texture] of [golf,hockey].entries()) {
        const node = new T.Group();
        node.position.set(-130,i ? -210 : 210,0);
        group.add(node);
        nodes.push(node);
        const body=new T.Mesh(new T.CylinderGeometry(133,128,38,96),teal);
        body.rotation.x=Math.PI/2;
        node.add(body);
        for (const [radius,tube,z,mat] of [[126,9,17,teal],[117,2,22,light],[131,2,-10,steel]]) {
            const rim=new T.Mesh(new T.TorusGeometry(radius,tube,12,96),mat);
            rim.position.z=z;
            node.add(rim);
        }
        texture.colorSpace=T.SRGBColorSpace;
        const face=new T.Mesh(new T.CircleGeometry(117,96),
            new T.MeshBasicMaterial({map:texture,toneMapped:false}));
        face.position.z=21;
        node.add(face);
        const path=new T.LineCurve3(node.position.clone(),hub.position.clone());
        for(const [radius,z,mat] of [[17,-24,steel],[3,-8,light]]) {
            const link=new T.Mesh(new T.TubeGeometry(path,1,radius,20,false),mat);
            link.position.z=z;
            group.add(link);
        }
        const blip=new T.Mesh(new T.SphereGeometry(6,12,8),new T.MeshBasicMaterial({color:0xffffff}));
        group.add(blip);
        blips.push({path,blip});
    }
    nodes.push(hub);
    const rotors=model.children.filter(o=>o.name.startsWith('Rotor'));
    function animate(t,dt,x,y,selected) {
        for(const rotor of rotors) rotor.rotation.y=t*[.18,-.12,.07][Number(rotor.name[5])];
        nodes.forEach((node,i)=>{
            const hot=i===selected;
            const damp=(from,to)=>T.MathUtils.damp(from,to,8,dt);
            node.rotation.y=damp(node.rotation.y,x*.28+.1*Math.cos(t*.7+i));
            node.rotation.x=damp(node.rotation.x,y*.2+.10*Math.sin(t*.8+i));
            node.position.z=damp(node.position.z,hot?26:0);
            node.scale.setScalar(damp(node.scale.x,hot?1.045:1));
        });
        blips.forEach(({path,blip},i)=>{
            path.getPoint((t*.36+i*.5)%1,blip.position);
            blip.position.z=-3;
        });
    }
    return {group,animate};
}

export function hockeyTexture(crest) {
    const label=document.createElement('canvas');
    label.width=label.height=512;
    const ctx=label.getContext('2d');
    ctx.fillStyle='#091522';
    ctx.fillRect(0,0,512,512);
    ctx.drawImage(crest,119,52,274,274);
    ctx.fillStyle='#f5ecd5';
    ctx.font='800 82px "Atkinson Hyperlegible Next", sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    ctx.fillText('SHLOB',256,404,405);
    return new T.CanvasTexture(label);
}
