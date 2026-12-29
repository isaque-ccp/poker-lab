// exact 169x169 win/tie counts over all boards (suit-isomorphic boards weighted)
#include <vector>
#include <map>
#include <array>
#include <algorithm>
#include <atomic>
#include <cstdio>
#include <cstdint>
#include <cmath>
#include <thread>
using namespace std; typedef uint64_t u64; typedef uint32_t u32;
// card = suit*13 + r, r 0=2..12=A
static int str_hi(int m){ m=(m<<1)|(m>>12&1); for(int i=9;i>=0;i--) if((m>>i&31)==31) return i+1; return 0;}
static int top(int m,int n){int o=0;while(n--){int b=31-__builtin_clz(m);o|=1<<b;m&=~(1<<b);}return o;}
static int ev(u64 c){int s[4],f=0;for(int i=0;i<4;i++){s[i]=c>>(13*i)&8191;if(__builtin_popcount(s[i])>=5)f=s[i];}
 int a=s[0]|s[1]|s[2]|s[3]; if(f){int h=str_hi(f);if(h)return 8<<26|h;}
 int q=s[0]&s[1]&s[2]&s[3]; if(q)return 7<<26|q<<13|top(a&~q,1);
 int odd=s[0]^s[1]^s[2]^s[3]; int two=((s[0]&s[1])|(s[0]&s[2])|(s[0]&s[3])|(s[1]&s[2])|(s[1]&s[3])|(s[2]&s[3])); int tr=two&odd; int pr=two&~odd;
 if(tr){int t=top(tr,1),r=(tr&~t)|pr; if(r)return 6<<26|t<<13|top(r,1);}
 if(f)return 5<<26|top(f,5); int h=str_hi(a); if(h)return 4<<26|h;
 if(tr)return 3<<26|tr<<13|top(a&~tr,2);
 if(pr){if(pr&(pr-1)){int p=top(pr,2);return 2<<26|p<<13|top(a&~p,1);}return 1<<26|pr<<13|top(a&~pr,3);}
 return top(a,5);}
int main(){ vector<u64> hm;vector<int> hc;
 for(int a=0;a<52;a++)for(int b=a+1;b<52;b++){int x=12-a%13,y=12-b%13,l=min(x,y),h=max(x,y);hc.push_back(x==y?l*13+l:(a/13==b/13?l*13+h:h*13+l));hm.push_back(1ull<<a|1ull<<b);}
 map<array<int,4>,int> B; 
 for(int a=0;a<52;a++)for(int b=a+1;b<52;b++)for(int c=b+1;c<52;c++)for(int d=c+1;d<52;d++)for(int e=d+1;e<52;e++){u64 m=1ull<<a|1ull<<b|1ull<<c|1ull<<d|1ull<<e;array<int,4>k;for(int i=0;i<4;i++)k[i]=m>>(13*i)&8191;sort(k.begin(),k.end());B[k]++;}
 vector<pair<u64,int>> bs;for(auto&p:B){u64 m=0;for(int i=0;i<4;i++)m|=(u64)p.first[i]<<(13*i);bs.push_back({m,p.second});}
 fprintf(stderr,"%zu boards\n",bs.size());
 int T=thread::hardware_concurrency();vector<vector<u64>>W(T,vector<u64>(28561)),D=W;atomic<size_t>nx{0};vector<thread>th;
 for(int t=0;t<T;t++)th.emplace_back([&,t]{u64*w=W[t].data(),*d=D[t].data();size_t i;while((i=nx++)<bs.size()){u64 b=bs[i].first;int k=bs[i].second;int n=0;static thread_local u64 m[1326];static thread_local int r[1326],c[1326];
  for(int h=0;h<1326;h++)if(!(hm[h]&b)){m[n]=hm[h];r[n]=ev(hm[h]|b);c[n++]=hc[h];}
  for(int x=0;x<n;x++){u64 mx=m[x];int rx=r[x];u64*wr=w+c[x]*169,*dr=d+c[x]*169;for(int y=0;y<n;y++){u64 v=(mx&m[y])?0:k;wr[c[y]]+=rx>r[y]?v:0;dr[c[y]]+=rx==r[y]?v:0;}}}});
 for(auto&x:th)x.join();for(int t=1;t<T;t++)for(int i=0;i<28561;i++)W[0][i]+=W[t][i],D[0][i]+=D[t][i];
 FILE*f=fopen("eq.bin","wb");for(int i=0;i<169;i++)for(int j=0;j<169;j++){double tot=W[0][i*169+j]+W[0][j*169+i]+D[0][i*169+j];uint16_t o[2]={(uint16_t)lround(65535*W[0][i*169+j]/tot),(uint16_t)lround(65535*D[0][i*169+j]/tot)};fwrite(o,2,2,f);
  if((i==0&&j==14)||(i==1&&j==28)||(i==168&&j==0))printf("%d v %d %.4f tie %.4f\n",i,j,(W[0][i*169+j]+D[0][i*169+j]/2.)/tot,D[0][i*169+j]/tot);}fclose(f);}
