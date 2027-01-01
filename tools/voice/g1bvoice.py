# 一年级上册第 5 到 9 章要念的话：同一套整句合成和核对。用法：python3 tools/g1bvoice.py show | <k> <n> | redo '<句子>'… | merge
import json, sys, subprocess, glob, os, re
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
import mvoice as M
LINES = sorted(set(json.load(open('/home/user/zw/dl/g1b-zh.json'))))
M.FIX.update({'只坐': 'zhi3 zuo4', '人少': 'ren2 shao3', '人多': 'ren2 duo1', '一样多': 'yi2 yang4 duo1', '一样大': 'yi2 yang4 da4', '颜色': 'yan2 se4', '亮起来': 'liang4 qi3 lai2', '加起来': 'jia1 qi3 lai2', '往下数': 'wang3 xia4 shu3',
              '两节': 'liang3 jie2', '两块': 'liang3 kuai4', '四分之一': 'si4 fen1 zhi1 yi1', '上去': 'shang4 qu4', '下来': 'xia4 lai2', '分成': 'fen1 cheng2', '拼成': 'pin1 cheng2', '涂上': 'tu2 shang4', '要上': 'yao4 shang4', '多少位': 'duo1 shao3 wei4',
              '几节': 'ji3 jie2', '几位': 'ji3 wei4', '一整个': 'yi4 zheng3 ge4', '一节一节点': 'yi4 jie2 yi4 jie2 dian3', '一位一位': 'yi2 wei4 yi2 wei4', '每一块': 'mei3 yi2 kuai4', '一半': 'yi2 ban4', '哪一个': 'na3 yi2 ge4', '这一个': 'zhe4 yi2 ge4', '按一下': 'an4 yi2 xia4', '一共': 'yi2 gong4', '这几块': 'zhe4 ji3 kuai4', '不一样大': 'bu4 yi2 yang4 da4'})
M.FIX.update({'一百': 'yi4 bai3', '一百零': 'yi4 bai3 ling2', '牌子': 'pai2 zi5', '看看': 'kan4 kan5', '号码': 'hao4 ma3', '不见了': 'bu2 jian4 le5', '座位表': 'zuo4 wei4 biao3', '问号': 'wen4 hao4', '几号': 'ji3 hao4', '等于': 'deng3 yu2', '多少': 'duo1 shao3', '那么多': 'na4 me5 duo1', '没有': 'mei2 you3', '还要': 'hai2 yao4', '要下': 'yao4 xia4', '有个': 'you3 ge4', '那里': 'na4 li3', '算一算': 'suan4 yi5 suan4'})
_cn = M.cn
M.cn = lambda n: '一百' if int(n) == 100 else ('一百零' + _cn(int(n) - 100) if 100 < int(n) < 110 else _cn(n))   # 原来只到九十九；101 到 109 只在选项里出现
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'点半': 'dian3 ban4', '两点': 'liang3 dian3', '两元': 'liang3 yuan2', '两角': 'liang3 jiao3', '硬币': 'ying4 bi4', '便宜': 'pian2 yi5', '最贵': 'zui4 gui4', '调到': 'tiao2 dao4', '调好': 'tiao2 hao3', '开车': 'kai1 che1', '还不对': 'hai2 bu2 dui4',
              '放得': 'fang4 de5', '滚得': 'gun3 de5', '不多': 'bu4 duo1', '不少': 'bu4 shao3', '拿回': 'na2 hui2', '一些': 'yi4 xie1', '放一点': 'fang4 yi4 dian3', '早一点': 'zao3 yi4 dian3', '这一样': 'zhe4 yi2 yang4', '两样': 'liang3 yang4', '多少钱': 'duo1 shao5 qian2',
              '这么多': 'zhe4 me5 duo1', '带了': 'dai4 le5', '买了': 'mai3 le5', '放了': 'fang4 le5', '修通了': 'xiu1 tong1 le5', '整条': 'zheng3 tiao2', '铁路': 'tie3 lu4', '探出头来': 'tan4 chu1 tou2 lai2', '他们': 'ta1 men5', '它们': 'ta1 men5', '切两下': 'qie1 liang3 xia4',
              '大果子': 'da4 guo3 zi5', '一朵云': 'yi4 duo3 yun2', '挡在': 'dang3 zai4', '路上': 'lu4 shang4', '上面': 'shang4 mian4', '下面': 'xia4 mian4', '或者': 'huo4 zhe3', '打过去': 'da3 guo4 qu4', '小石子': 'xiao3 shi2 zi3', '特别快': 'te4 bie2 kuai4', '小石头': 'xiao3 shi2 tou5',
              '飞过来了': 'fei1 guo4 lai2 le5', '躲开': 'duo3 kai1', '一种': 'yi4 zhong3', '图案': 'tu2 an4', '这一次': 'zhe4 yi2 ci4', '放不下了': 'fang4 bu2 xia4 le5', '时间': 'shi2 jian1', '几点': 'ji3 dian3', '钟上': 'zhong1 shang4', '角': 'jiao3', '元': 'yuan2', '分': 'fen1', '零': 'ling2', '钟': 'zhong1', '钱': 'qian2', '点': 'dian3', '别拍到': 'bie2 pai1 dao4'})
M.FIX.update({'地走': 'de5 zou3', '东西': 'dong1 xi5', '车站': 'che1 zhan4', '几十几': 'ji3 shi2 ji3', '不够下': 'bu2 gou4 xia4', '有人下': 'you3 ren2 xia4', '数到': 'shu3 dao4', '上来': 'shang4 lai2', '下去': 'xia4 qu4', '小时': 'xiao3 shi2', '半个': 'ban4 ge4', '一个': 'yi2 ge4', '这里': 'zhe4 li3', '放好了': 'fang4 hao3 le5', '一下': 'yi2 xia4', '拨': 'bo1', '认': 'ren4', '纸币': 'zhi3 bi4', '前面': 'qian2 mian4', '后面': 'hou4 mian4', '谁大谁小': 'shui2 da4 shui2 xiao3', '座位表': 'zuo4 wei4 biao3', '坐满': 'zuo4 man3', '整节': 'zheng3 jie2', '大站': 'da4 zhan4', '几位': 'ji3 wei4', '十位': 'shi2 wei4', '一位': 'yi2 wei4'})
M.FIX.update({'一年级': 'yi1 nian2 ji2', '下册': 'xia4 ce4', '线路图': 'xian4 lu4 tu2', '看一看': 'kan4 yi5 kan4', '哪里': 'na3 li3', '第一段': 'di4 yi1 duan4', '这一段': 'zhe4 yi2 duan4', '分组': 'fen1 zu3', '平分': 'ping2 fen1', '以内': 'yi3 nei4', '认识': 'ren4 shi5', '钟表': 'zhong1 biao3'})
M.FIX.update({'彩带': 'cai3 dai4', '最长': 'zui4 chang2', '太长': 'tai4 chang2', '一样长': 'yi2 yang4 chang2', '那么长': 'na4 me5 chang2', '够长': 'gou4 chang2', '长的': 'chang2 de5', '长几个': 'chang2 ji3 ge4', '就长': 'jiu4 chang2', '带长': 'dai4 chang2', '个长': 'ge4 chang2', '到长': 'dao4 chang2', '从长': 'cong2 chang2', '长短': 'chang2 duan3', '长度': 'chang2 du4',
              '量一量': 'liang2 yi5 liang2', '量': 'liang2', '长': 'chang2', '比一比': 'bi3 yi5 bi3', '绳子': 'sheng2 zi5', '方块': 'fang1 kuai4', '一块': 'yi2 kuai4', '一头': 'yi4 tou2', '一条': 'yi4 tiao2', '一对': 'yi2 dui4', '一起': 'yi4 qi3', '没办法': 'mei2 ban4 fa3', '搬不动': 'ban1 bu2 dong4',
              '红队': 'hong2 dui4', '蓝队': 'lan2 dui4', '两队': 'liang3 dui4', '不一样多': 'bu4 yi2 yang4 duo1', '不够': 'bu2 gou4', '弄好了': 'nong4 hao3 le5', '对齐': 'dui4 qi2', '伸得': 'shen1 de5', '哪条': 'na3 tiao2', '补上': 'bu3 shang4', '正好': 'zheng4 hao3', '木板': 'mu4 ban3', '剩下': 'sheng4 xia4',
              '比多少': 'bi3 duo1 shao3', '排队': 'pai2 dui4', '退回': 'tui4 hui2', '两种': 'liang3 zhong3', '最矮': 'zui4 ai3', '最少': 'zui4 shao3', '人少': 'ren2 shao3', '少几位': 'shao3 ji3 wei4', '多几位': 'duo1 ji3 wei4', '几个': 'ji3 ge4', '手拉手': 'shou3 la1 shou3', '乘客': 'cheng2 ke4', '排在': 'pai2 zai4', '摆到': 'bai3 dao4', '摆上': 'bai3 shang4', '摆好': 'bai3 hao3', '摆多了': 'bai3 duo1 le5', '请多了': 'qing3 duo1 le5', '排得': 'pai2 de5', '一样的': 'yi2 yang4 de5', '哪块': 'na3 kuai4', '这块': 'zhe4 kuai4', '这条': 'zhe4 tiao2', '另一头': 'ling4 yi4 tou2', '上面': 'shang4 mian4', '第二段': 'di4 er4 duan4'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'这个数': 'zhe4 ge5 shu4', '的数': 'de5 shu4', '个数': 'ge4 shu4', '哪个数': 'na3 ge5 shu4', '两个数': 'liang3 ge5 shu4', '几个数': 'ji3 ge5 shu4', '数过去': 'shu3 guo4 qu4', '数轴': 'shu4 zhou2', '三位数': 'san1 wei4 shu4', '数字': 'shu4 zi4',
              '一千': 'yi4 qian1', '一百一十': 'yi4 bai3 yi1 shi2', '百一十': 'bai3 yi1 shi2', '一共': 'yi2 gong4', '一条': 'yi4 tiao2', '一大块': 'yi2 da4 kuai4', '一小块': 'yi4 xiao3 kuai4', '块是一': 'kuai4 shi4 yi1', '一格一格': 'yi4 ge2 yi4 ge2', '一个一个': 'yi2 ge4 yi2 ge4',
              '一截': 'yi4 jie2', '一位': 'yi2 wei4', '一格': 'yi4 ge2', '一段': 'yi2 duan4', '一下': 'yi2 xia4', '一题': 'yi4 ti2', '一样': 'yi2 yang4', '对一对': 'dui4 yi5 dui4', '拨一拨': 'bo1 yi5 bo1', '试一试': 'shi4 yi5 shi4', '想一想': 'xiang3 yi5 xiang3', '听一听': 'ting1 yi5 ting1', '点一点': 'dian3 yi5 dian3',
              '长的': 'chang2 de5', '合起来': 'he2 qi3 lai2', '还多': 'hai2 duo1', '多少': 'duo1 shao3', '少一截': 'shao3 yi4 jie2', '多一截': 'duo1 yi4 jie2', '大小': 'da4 xiao3', '亮着': 'liang4 zhe5', '空格': 'kong4 ge2', '两头': 'liang3 tou2', '才对': 'cai2 dui4', '粉色': 'fen3 se4',
              '减去': 'jian3 qu4', '正好': 'zheng4 hao3', '整十': 'zheng3 shi2', '凑成': 'cou4 cheng2', '退到': 'tui4 dao4', '巧算': 'qiao3 suan4', '认识': 'ren4 shi5', '几百': 'ji3 bai3', '去掉': 'qu4 diao4', '分不出': 'fen1 bu4 chu1', '分出': 'fen1 chu1', '二年级': 'er4 nian2 ji2', '上册': 'shang4 ce4',
              '拆成': 'chai1 cheng2', '拆法': 'chai1 fa3', '拆开': 'chai1 kai1', '拆好了': 'chai1 hao3 le5', '拨好了': 'bo1 hao3 le5', '拨出': 'bo1 chu1', '按好了': 'an4 hao3 le5', '放大': 'fang4 da4', '圈起来': 'quan1 qi3 lai2', '圈出来': 'quan1 chu1 lai2', '小圆圈': 'xiao3 yuan2 quan1', '拿下来': 'na2 xia4 lai2', '放上去': 'fang4 shang4 qu4',
              '加法': 'jia1 fa3', '减法': 'jian3 fa3', '百位': 'bai3 wei4', '比起': 'bi3 qi3', '知道了': 'zhi1 dao4 le5', '以内': 'yi3 nei4', '第十一': 'di4 shi2 yi1', '第十二': 'di4 shi2 er4', '那一位': 'na4 yi2 wei4', '那一段': 'na4 yi2 duan4', '那一格': 'na4 yi4 ge2', '这一位': 'zhe4 yi2 wei4', '这一格': 'zhe4 yi4 ge2', '看一位': 'kan4 yi2 wei4'})
M.FIX.update({'个位': 'ge4 wei4', '算起': 'suan4 qi3', '减起': 'jian3 qi3', '满十': 'man3 shi2', '进一': 'jin4 yi1', '进位': 'jin4 wei4', '的一': 'de5 yi1', '借一个': 'jie4 yi2 ge4', '一个十': 'yi2 ge4 shi2', '一个百': 'yi2 ge4 bai3', '十个一': 'shi2 ge4 yi1', '十个十': 'shi2 ge4 shi2', '十个': 'shi2 ge4', '不够减': 'bu2 gou4 jian3', '不够拿': 'bu2 gou4 na2', '够减': 'gou4 jian3', '够拿': 'gou4 na2', '借不出来': 'jie4 bu4 chu1 lai2', '不用': 'bu2 yong4', '不对': 'bu2 dui4', '别忘了': 'bie2 wang4 le5', '借走了': 'jie4 zou3 le5', '被借走': 'bei4 jie4 zou3', '一位算': 'yi2 wei4 suan4',
              '小格子': 'xiao3 ge2 zi5', '上面': 'shang4 mian4', '上的数': 'shang4 de5 shu4', '写上了': 'xie3 shang4 le5', '帮你': 'bang1 ni3', '算错': 'suan4 cuo4', '点出来': 'dian3 chu1 lai2', '找到了': 'zhao3 dao4 le5', '找一找': 'zhao3 yi5 zhao3', '应该': 'ying1 gai1', '是几': 'shi4 ji3', '是零': 'shi4 ling2', '这道题': 'zhe4 dao4 ti2', '有一位': 'you3 yi2 wei4',
              '换掉': 'huan4 diao4', '换成': 'huan4 cheng2', '换好了': 'huan4 hao3 le5', '一格': 'yi4 ge2', '左边': 'zuo3 bian1', '拆一拆': 'chai1 yi5 chai1', '不用拆': 'bu2 yong4 chai1', '空的': 'kong1 de5', '还没': 'hai2 mei2', '还剩': 'hai2 sheng4', '还有': 'hai2 you3', '按钮': 'an4 niu3', '下面': 'xia4 mian4', '现在': 'xian4 zai4', '连进': 'lian2 jin4', '连退': 'lian2 tui4', '两位': 'liang3 wei4', '第三段': 'di4 san1 duan4', '加减法': 'jia1 jian3 fa3', '数字': 'shu4 zi4', '拿走': 'na2 zou3', '都够': 'dou1 gou4', '都换': 'dou1 huan4', '满了': 'man3 le5', '向十位': 'xiang4 shi2 wei4', '向百位': 'xiang4 bai3 wei4', '从十位': 'cong2 shi2 wei4', '从百位': 'cong2 bai3 wei4', '再从': 'zai4 cong2', '先从': 'xian1 cong2', '就点': 'jiu4 dian3', '它左边': 'ta1 zuo3 bian1'})
M.FIX.update({'重多少': 'zhong4 duo1 shao3', '重几': 'zhong4 ji3', '一样重': 'yi2 yang4 zhong4', '太重': 'tai4 zhong4', '够重': 'gou4 zhong4', '就重': 'jiu4 zhong4', '最重': 'zui4 zhong4', '重的': 'zhong4 de5', '重量': 'zhong4 liang4', '比轻重': 'bi3 qing1 zhong4', '砝码': 'fa3 ma3', '秤上': 'cheng4 shang4', '长几': 'chang2 ji3', '长度': 'chang2 du4', '多长': 'duo1 chang2', '米长': 'mi3 chang2', '一样长': 'yi2 yang4 chang2', '够长': 'gou4 chang2', '长绳子': 'chang2 sheng2 zi5', '短绳子': 'duan3 sheng2 zi5', '绳子': 'sheng2 zi5', '尺子': 'chi3 zi5', '沙子': 'sha1 zi5', '一根': 'yi4 gen1', '一条': 'yi4 tiao2', '一袋': 'yi2 dai4', '一扇': 'yi2 shan4', '一棵': 'yi4 ke1', '一支': 'yi4 zhi1', '一本': 'yi4 ben3', '一张': 'yi4 zhang1', '一节': 'yi4 jie2', '一个': 'yi2 ge4', '一边': 'yi4 bian1', '一共': 'yi2 gong4', '一步': 'yi2 bu4', '一点': 'yi4 dian3', '挪一挪': 'nuo2 yi5 nuo2', '一米': 'yi4 mi3', '一千克': 'yi4 qian1 ke4', '量一量': 'liang2 yi5 liang2', '平了': 'ping2 le5', '放不下': 'fang4 bu2 xia4', '对好': 'dui4 hao3', '对着': 'dui4 zhe5', '还是': 'hai2 shi4', '应该': 'ying1 gai1', '大约': 'da4 yue1', '包裹': 'bao1 guo3', '厘米': 'li2 mi3', '千克': 'qian1 ke4', '估一估': 'gu1 yi5 gu1', '车厢': 'che1 xiang1', '大米': 'da4 mi3', '接起来': 'jie1 qi3 lai2', '两百': 'liang3 bai3'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'乘': 'cheng2', '除以': 'chu2 yi3', '乘法': 'cheng2 fa3', '除法': 'chu2 fa3', '乘除': 'cheng2 chu2', '乘法表': 'cheng2 fa3 biao3', '就是': 'jiu4 shi4', '这就是': 'zhe4 jiu4 shi4', '排好了队': 'pai2 hao3 le5 dui4',
              '一排一排点': 'yi4 pai2 yi4 pai2 dian3', '一列一列点': 'yi2 lie4 yi2 lie4 dian3', '一排一排数': 'yi4 pai2 yi4 pai2 shu3', '五个五个数': 'wu3 ge4 wu3 ge4 shu3', '两个两个数': 'liang3 ge4 liang3 ge4 shu3',
              '这一排': 'zhe4 yi4 pai2', '这一列': 'zhe4 yi2 lie4', '数一数': 'shu3 yi5 shu3', '每排': 'mei3 pai2', '站了': 'zhan4 le5', '算式': 'suan4 shi4', '对不上': 'dui4 bu2 shang4', '一遍': 'yi2 bian4', '平均分': 'ping2 jun1 fen1',
              '一份': 'yi2 fen4', '一家': 'yi4 jia1', '小故事': 'xiao3 gu4 shi5', '这件事': 'zhe4 jian4 shi4', '几个几': 'ji3 ge4 ji3', '几个一份': 'ji3 ge4 yi2 fen4', '每节': 'mei3 jie2', '小车': 'xiao3 che1', '来算': 'lai2 suan4'})
M.FIX.update({'整百': 'zheng3 bai3', '心算': 'xin1 suan4', '凑成': 'cou4 cheng2', '凑不成': 'cou4 bu4 cheng2', '大步': 'da4 bu4', '小步': 'xiao3 bu4', '一大步': 'yi2 da4 bu4', '一小步': 'yi4 xiao3 bu4', '那一大步': 'na4 yi2 da4 bu4',
              '补回': 'bu3 hui2', '退回': 'tui4 hui2', '往回': 'wang3 hui2', '往前': 'wang3 qian2', '走好': 'zou3 hao3', '走过了': 'zou3 guo4 le5', '符号': 'fu2 hao4', '才对': 'cai2 dui4', '几号站': 'ji3 hao4 zhan4', '号站': 'hao4 zhan4',
              '九十几': 'jiu3 shi2 ji3', '几个一': 'ji3 ge4 yi1', '几个十': 'ji3 ge4 shi2', '三个三个数': 'san1 ge4 san1 ge4 shu3', '四个四个数': 'si4 ge4 si4 ge4 shu3', '一站': 'yi2 zhan4', '一百站': 'yi4 bai3 zhan4', '多少站': 'duo1 shao3 zhan4',
              '记的数': 'ji4 de5 shu4', '加得': 'jia1 de5', '减得': 'jian3 de5', '圆圈': 'yuan2 quan1', '右边': 'you4 bian5', '少一个': 'shao3 yi2 ge4', '多一个': 'duo1 yi2 ge4', '到站了': 'dao4 zhan4 le5', '二年级': 'er4 nian2 ji2', '一共': 'yi2 gong4'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'一美元': 'yi4 mei3 yuan2', '美元': 'mei3 yuan2', '十元': 'shi2 yuan2', '几元几角': 'ji3 yuan2 ji3 jiao3', '找钱': 'zhao3 qian2', '要找的钱': 'yao4 zhao3 de5 qian2', '认钱': 'ren4 qian2', '一堆': 'yi4 dui1', '每一堆': 'mei3 yi4 dui1', '哪一堆': 'na3 yi4 dui1', '这一堆': 'zhe4 yi4 dui1',
              '大于号': 'da4 yu2 hao4', '小于号': 'xiao3 yu2 hao4', '等于号': 'deng3 yu2 hao4', '不算': 'bu2 suan4', '不一样大': 'bu4 yi2 yang4 da4', '分得': 'fen1 de5', '分的': 'fen1 de5', '份数': 'fen4 shu4', '每一份': 'mei3 yi2 fen4', '几份': 'ji3 fen4', '切成': 'qie1 cheng2',
              '多切一份': 'duo1 qie1 yi2 fen4', '少切一份': 'shao3 qie1 yi2 fen4', '一整条': 'yi4 zheng3 tiao2', '这条纸': 'zhe4 tiao2 zhi3', '分数': 'fen1 shu4', '几分之几': 'ji3 fen1 zhi1 ji3', '几分之一': 'ji3 fen1 zhi1 yi1', '分之': 'fen1 zhi1', '那么多': 'na4 me5 duo1', '吃得': 'chi1 de5', '吃了': 'chi1 le5',
              '付得': 'fu4 de5', '付好了': 'fu4 hao3 le5', '付好': 'fu4 hao3', '付出去': 'fu4 chu1 qu4', '带的钱': 'dai4 de5 qian2', '差多少': 'cha4 duo1 shao3', '价钱': 'jia4 qian2', '这张钱': 'zhe4 zhang1 qian2', '客人': 'ke4 ren2', '台子': 'tai2 zi5', '画出来': 'hua4 chu1 lai2', '越多': 'yue4 duo1', '越小': 'yue4 xiao3',
              '够不够': 'gou4 bu2 gou4', '第三段': 'di4 san1 duan4', '第四段': 'di4 si4 duan4', '涂了': 'tu2 le5', '涂好': 'tu2 hao3', '涂的': 'tu2 de5', '没涂': 'mei2 tu2', '切好': 'qie1 hao3', '一笔': 'yi4 bi3', '两笔': 'liang3 bi3', '这两笔': 'zhe4 liang3 bi3', '钱数': 'qian2 shu4', '加起来': 'jia1 qi3 lai2', '换一种': 'huan4 yi4 zhong3', '说法': 'shuo1 fa3'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'容量': 'rong2 liang4', '长针': 'chang2 zhen1', '拨一点': 'bo1 yi4 dian3', '加一点': 'jia1 yi4 dian3', '退回一点': 'tui4 hui2 yi4 dian3', '这么一点': 'zhe4 me5 yi4 dian3', '拨好': 'bo1 hao3', '往回拨': 'wang3 hui2 bo1',
              '过了': 'guo4 le5', '时候': 'shi2 hou5', '再过': 'zai4 guo4', '多久': 'duo1 jiu3', '小时': 'xiao3 shi2', '半个': 'ban4 ge5', '到站': 'dao4 zhan4', '开车': 'kai1 che1', '几点几分': 'ji3 dian3 ji3 fen1',
              '上午': 'shang4 wu3', '下午': 'xia4 wu3', '中午': 'zhong1 wu3', '午饭': 'wu3 fan4', '午睡': 'wu3 shui4', '起来': 'qi3 lai2', '以前': 'yi3 qian2', '以后': 'yi3 hou4', '十二点': 'shi2 er4 dian3', '背着': 'bei1 zhe5',
              '书包': 'shu1 bao1', '上学': 'shang4 xue2', '放学': 'fang4 xue2', '教室': 'jiao4 shi4', '看书': 'kan4 shu1', '踢球': 'ti1 qiu2', '气球': 'qi4 qiu2', '回家': 'hui2 jia1', '早饭': 'zao3 fan4', '吃过': 'chi1 guo4',
              '一天': 'yi4 tian1', '一个一个点': 'yi2 ge4 yi2 ge4 dian3', '更早': 'geng4 zao3', '从早到晚': 'cong2 zao3 dao4 wan3', '两个时间': 'liang3 ge5 shi2 jian1', '几个时间': 'ji3 ge5 shi2 jian1', '前一个': 'qian2 yi2 ge4', '后一个': 'hou4 yi2 ge4',
              '一杯': 'yi4 bei1', '一桶': 'yi4 tong3', '一勺': 'yi4 shao2', '一小瓶': 'yi4 xiao3 ping2', '一浴缸': 'yi2 yu4 gang1', '一鱼缸': 'yi4 yu2 gang1', '一升': 'yi4 sheng1', '几升': 'ji3 sheng1', '几杯': 'ji3 bei1',
              '装的': 'zhuang1 de5', '装得': 'zhuang1 de5', '能装': 'neng2 zhuang1', '多装': 'duo1 zhuang1', '倒进': 'dao4 jin4', '倒出': 'dao4 chu1', '水箱': 'shui3 xiang1', '放掉': 'fang4 diao4', '放得': 'fang4 de5', '不到': 'bu2 dao4',
              '两样': 'liang3 yang4', '两个桶': 'liang3 ge5 tong3', '红的': 'hong2 de5', '蓝的': 'lan2 de5', '红桶': 'hong2 tong3', '蓝桶': 'lan2 tong3', '第五段': 'di4 wu3 duan4', '第六段': 'di4 liu4 duan4', '认识升': 'ren4 shi5 sheng1',
              '弄好': 'nong4 hao3', '太多了': 'tai4 duo1 le5', '还不够': 'hai2 bu2 gou4', '过头了': 'guo4 tou2 le5', '牛奶': 'niu2 nai3', '一点': 'yi4 dian3', '点一下': 'dian3 yi2 xia4'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
M.FIX.update({'空着': 'kong4 zhe5', '空的地方': 'kong4 de5 di4 fang5'}); M.KEYS = sorted(M.FIX, key=len, reverse=True)   # 第 14、15 章
M.FIX.update({'红车': 'hong2 che1', '蓝车': 'lan2 che1', '分坐': 'fen1 zuo4', '空座位': 'kong4 zuo4 wei4', '空空的车': 'kong1 kong1 de5 che1', '谁多谁少': 'shui2 duo1 shui2 shao3', '分合': 'fen1 he2', '分与合': 'fen1 yu3 he2', '数的分': 'shu4 de5 fen1', '算一算': 'suan4 yi5 suan4', '接着数': 'jie1 zhe5 shu3', '往回数': 'wang3 hui2 shu3', '慢慢数': 'man4 man4 shu3', '站数': 'zhan4 shu4', '这一位': 'zhe4 yi2 wei4', '分一分': 'fen1 yi5 fen1', '和几': 'he2 ji3', '上册': 'shang4 ce4', '数到十': 'shu3 dao4 shi2', '从小排到大': 'cong2 xiao3 pai2 dao4 da4', '一位乘客': 'yi2 wei4 cheng2 ke4', '再分一次': 'zai4 fen1 yi2 ci4', '都上车': 'dou1 shang4 che1', '退一站': 'tui4 yi2 zhan4', '全下车': 'quan2 xia4 che1', '又上来': 'you4 shang4 lai2', '下车了': 'xia4 che1 le5', '分开坐': 'fen1 kai1 zuo4', '坐到': 'zuo4 dao4', '几个': 'ji3 ge4', '和全': 'he2 quan2', '减': 'jian3', '来减': 'lai2 jian3', '凑不成': 'cou4 bu4 cheng2', '不对': 'bu2 dui4'}); M.KEYS = sorted(M.FIX, key=len, reverse=True)   # 一年级上册第 1 到 4 章
M.FIX.update({'前面数': 'qian2 mian4 shu3', '后面数': 'hou4 mian4 shu3', '排一排': 'pai2 yi5 pai2', '拼不成': 'pin1 bu4 cheng2', '都点出来': 'dou1 dian3 chu1 lai2', '不是': 'bu2 shi4', '头上': 'tou2 shang4', '星星': 'xing1 xing5', '正方形': 'zheng4 fang1 xing2', '长方形': 'chang2 fang1 xing2', '图形': 'tu2 xing2', '十几': 'shi2 ji3', '减几': 'jian3 ji3', '加几': 'jia1 ji3', '第几': 'di4 ji3', '排第几': 'pai2 di4 ji3', '数到二十': 'shu3 dao4 er4 shi2', '再找找': 'zai4 zhao3 zhao5', '再试试': 'zai4 shi4 shi5', '那两块': 'na4 liang3 kuai4', '这两块': 'zhe4 liang3 kuai4', '哪两块': 'na3 liang3 kuai4', '四条边': 'si4 tiao2 bian1', '凑十': 'cou4 shi2', '十里': 'shi2 li3', '小故事': 'xiao3 gu4 shi5', '立体': 'li4 ti3', '平面': 'ping2 mian4', '下车铃': 'xia4 che1 ling2', '关门': 'guan1 men2'}); M.KEYS = sorted(M.FIX, key=len, reverse=True)   # 第 5 到 9 章
def clockzh(m):
    h, mi = int(m.group(1)), int(m.group(2)); hh = '两' if h == 2 else M.cn(h)
    return hh + '点' + ('' if mi == 0 else '半' if mi == 30 else ('零' if mi < 10 else '') + M.cn(mi) + '分')
def pre(t):
    t = re.sub(r'(\d+):(\d\d)', clockzh, t.replace('1000', '一千').replace('200', '两百').replace('400', '四百'))
    t = re.sub(r'(?<!\d)2 (厘米|米|克|千克)', r'两\1', t)
    return re.sub(r'(?<!\d)2 (元|角)', r'两\1', t)
_toks = M.toks
ALT = {'10 减 1，等于多少？': '10，减 1，等于多少？', '5 减 0，等于多少？': '5，减 0，等于多少？'}   # 这两句连着念，“减”字听不清：在“减”前面停一下
def toks(t):
    t = ALT.get(t, t)
    t = t.replace('第 2 位', '第二位')   # “第 2 位”是第二位，不念“两位”
    h, tk = _toks(pre(re.sub(r'(?<!\d)(?<!第 )2 (节|排|个|位|站)', r'两\1', t.replace('\u3000', '，'))))   # 第一段　认识…：中间的空格念成一个停顿
    for q in range(1, len(tk)):
        if tk[q] in ('yi4', 'yi2') and tk[q - 1] == 'zhi1': tk[q] = 'yi1'   # 四分之一
        if tk[q] in ('yi4', 'yi2') and tk[q - 1] == 'di4': tk[q] = 'yi1'   # 第一段
        if tk[q] in ('yi4', 'yi2') and q + 1 < len(tk) and tk[q + 1] == 'de5' and tk[q - 1] in ('duo1', 'shao3'): tk[q] = 'yi1'   # 比 10 多 1 的数
    if tk[:3] == ['yi4', 'nian2', 'ji2']: tk[0] = 'yi1'   # 一年级
    return h, tk
M.toks = toks
O = '/home/user/zw/dl/g1b/'; os.makedirs(O, exist_ok=True)
if sys.argv[1] == 'show':
    print(len(LINES))
    for t in LINES:
        h, tk = M.toks(t); print(t, '→', ' '.join(tk), [q for q in tk if q not in M.TOK] or '')
    sys.exit()
if sys.argv[1] == 'merge':
    d = {}
    for f in sorted(glob.glob(O + 'part-*.json')): d.update(json.load(open(f)))
    print('clips', len(d), 'missing', [t for t in LINES if t not in d])
    open('/home/claude/homemap/site/voice/zh-g1b.js', 'w', encoding='utf-8').write('// 数字列车的中文整句语音，一年级上册第 5 到 9 章（20 以内的数和加减、图形、第几个）要念的话。合成和核对的办法同别的几份。\nexport default ' + json.dumps({t: d[t] for t in LINES if t in d}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    sys.exit()
SR = M.SR
only = sys.argv[1] == 'redo'
k, n = (0, 1) if only else (int(sys.argv[1]), int(sys.argv[2]))
def back(y):
    b = M.enc(y, f'/tmp/c18t{k}{os.getpid()}'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'/tmp/c18t{k}{os.getpid()}.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
d = {}; have = set()
if not only:
    for f in glob.glob(O + 'part-*.json'): have |= set(json.load(open(f)))
todo = sys.argv[2:] if only else [t for i, t in enumerate(LINES) if i % n == k and t not in have]
for t in todo:
    h, tk = M.toks(t); want = M.py(h); ok = None; first = None
    for sc in ((1.03, 1.09, 1.15, 0.97) if only else (1.06, 1.0, 1.12)):
        for sd in (range(8, 30) if only else range(8)):
            mel, mag, a, b, n_, cum, F = M.synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = M.norm(M.trim(M.istft(mag, a, b, 256, n_)))
            if first is None: first = y
            if M.dist(want, M.py(M.hear(y))): continue
            b64, y2 = back(y)
            if M.dist(want, M.py(M.hear(y2))) == 0: ok = b64; break
        if ok: break
    if not ok: print('NOT CLEAR', t, '→', M.hear(first), flush=True); ok = None if only else back(first)[0]
    if ok: d[t] = ok
json.dump(d, open(O + (f'part-12redo{os.getpid()}.json' if only else f'part-{k}{sys.argv[3] if len(sys.argv) > 3 else ""}.json'), 'w'), ensure_ascii=False); print(k, 'wrote', len(d))
