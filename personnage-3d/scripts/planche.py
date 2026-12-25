"""Planche de presentation : python planche.py dossier_rendus"""
import sys
from PIL import Image, ImageDraw, ImageFont
d=sys.argv[1]; W,H=3840,2700; bg=(24,26,29); s=Image.new('RGB',(W,H),bg); g=ImageDraw.Draw(s)
f=lambda n: ImageFont.load_default(size=n)
def put(n,t,x,y,w,h):
    i=Image.open(f'{d}/{n}.png').convert('RGB'); r=max(w/i.width,h/i.height); i=i.resize((round(i.width*r),round(i.height*r)),Image.LANCZOS); a=(i.width-w)//2; b=(i.height-h)//2; s.paste(i.crop((a,b,a+w,b+h)),(x,y)); g.text((x,y+h+12),t,font=f(30),fill=(190,194,200))
m,q=70,30; g.text((m,46),'Homme, 20 ans',font=f(64),fill=(238,238,236)); 
cw=(W-2*m-4*q)//5; h=1000; y=170
for k,(n,t) in enumerate([('3_Profil_Gauche','Profil gauche'),('2_Portrait_Trois_Quarts','Trois quarts'),('1_Portrait_Face','Face'),('4_Profil_Droit','Profil droit'),('5_Dos','Dos')]): put(n,t,m+k*(cw+q),y,cw,h)
y=1270; h=1330; bw=800; put('6_Corps_Face','Corps, face',m,y,bw,h); put('7_Corps_Profil','Corps, profil',m+bw+q,y,bw,h); x=m+2*(bw+q); put('8_Gros_Plan','Gros plan',x,y,W-m-x,h)
s.save(f'{d}/Planche_Presentation.png')
