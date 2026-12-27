from world import *
n=120;reset(n=n);mats();N=range(n)
nl=alley(n=N,bin_=False,flick=lambda f:.12 if f in(2,3,60,61,63) else 1);key3(60);light('AREA',(1.6,-4.5,2.2),(0,0,1.2),90,size=1.5,col='#ffd9a0')
G_,l=trash((0,-.2,0),1.75);t0=16
HD,E_,B_,HT=head(None,(0,-.2,0));up=lambda f:.95*st(f,t0,10)-.42*st(f,40,5)+.66*st(f,54,8)
ease(HD,'location',N,lambda f:(.0,-.2,.62+up(f)));HD.scale=(.78,)*3
ease(l,'location',N,lambda f:(0,0,max(1.03,(.62+up(f)+1.12)/1.75)+.02*max(0,math.sin(f*.9))*(5<f<t0)));ease(l,'rotation_euler',N,lambda f:(0,.05*math.sin(f*.9)*(5<f<t0)+.16*st(f,t0,6)+.05*math.sin(f*.12)*(f>t0+8),0))
ease(l,'scale',N,lambda f:(1,1,1))
lk=lambda f:(-.11*st(f,t0+8,4)+.22*st(f,30,4)-.11*st(f,50,5),0);act(E_,B_,N,lk,bl(28,48,76,79,104),lambda f:.07*st(f,56,5)+(.05*abs(math.sin((f-84)*.35)) if 84<f<102 else 0))
ease(HD,'rotation_euler',N,lambda f:(0,.05*math.sin(f*.07),lk(f)[0]*2.4))
g=glove(None,'point',1.0,flip=-1);ease(g,'location',N,lambda f:(.86,-.95,-.6+2.55*st(f,58,9)));ease(g,'rotation_euler',N,lambda f:(0,-.25+.22*math.sin(f*.45)*(66<f<96),0))
camera(lambda f:((.15*(1-f/n),-11.6+.7*eio(f/n),2.6),(0,0,2.3),(0,0,1)),N,lens=56,fstop=2.8);finish('s6',n)
