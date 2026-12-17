from PIL import Image
for name in ('core','chamber'):
    image=Image.open('blender/renders/'+name+'.png')
    image.save('images/'+name+'.webp',quality=88)
    if name=='core':
        image.resize((600,600),Image.Resampling.LANCZOS).save('images/core-small.webp',quality=86)
