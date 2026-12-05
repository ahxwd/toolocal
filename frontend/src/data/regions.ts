export interface RegionItem {
  code: string
  province: string
  city: string
  abbr: string
  level: '直辖市' | '省会' | '地级市' | '自治州' | '地区' | '盟' | '省直辖' | '港澳台'
  areaCode: string
  zipCode: string
}

export const REGION_DATA: RegionItem[] = [
  // 直辖市
  { code: '110000', province: '北京市', city: '北京市', abbr: '京', level: '直辖市', areaCode: '010', zipCode: '100000' },
  { code: '120000', province: '天津市', city: '天津市', abbr: '津', level: '直辖市', areaCode: '022', zipCode: '300000' },
  { code: '310000', province: '上海市', city: '上海市', abbr: '沪', level: '直辖市', areaCode: '021', zipCode: '200000' },
  { code: '500000', province: '重庆市', city: '重庆市', abbr: '渝', level: '直辖市', areaCode: '023', zipCode: '400000' },

  // 河北省
  { code: '130100', province: '河北省', city: '石家庄市', abbr: '冀', level: '省会', areaCode: '0311', zipCode: '050000' },
  { code: '130200', province: '河北省', city: '唐山市', abbr: '冀', level: '地级市', areaCode: '0315', zipCode: '063000' },
  { code: '130300', province: '河北省', city: '秦皇岛市', abbr: '冀', level: '地级市', areaCode: '0335', zipCode: '066000' },
  { code: '130400', province: '河北省', city: '邯郸市', abbr: '冀', level: '地级市', areaCode: '0310', zipCode: '056000' },
  { code: '130500', province: '河北省', city: '邢台市', abbr: '冀', level: '地级市', areaCode: '0319', zipCode: '054000' },
  { code: '130600', province: '河北省', city: '保定市', abbr: '冀', level: '地级市', areaCode: '0312', zipCode: '071000' },
  { code: '130700', province: '河北省', city: '张家口市', abbr: '冀', level: '地级市', areaCode: '0313', zipCode: '075000' },
  { code: '130800', province: '河北省', city: '承德市', abbr: '冀', level: '地级市', areaCode: '0314', zipCode: '067000' },
  { code: '130900', province: '河北省', city: '沧州市', abbr: '冀', level: '地级市', areaCode: '0317', zipCode: '061000' },
  { code: '131000', province: '河北省', city: '廊坊市', abbr: '冀', level: '地级市', areaCode: '0316', zipCode: '065000' },
  { code: '131100', province: '河北省', city: '衡水市', abbr: '冀', level: '地级市', areaCode: '0318', zipCode: '053000' },

  // 山西省
  { code: '140100', province: '山西省', city: '太原市', abbr: '晋', level: '省会', areaCode: '0351', zipCode: '030000' },
  { code: '140200', province: '山西省', city: '大同市', abbr: '晋', level: '地级市', areaCode: '0352', zipCode: '037000' },
  { code: '140300', province: '山西省', city: '阳泉市', abbr: '晋', level: '地级市', areaCode: '0353', zipCode: '045000' },
  { code: '140400', province: '山西省', city: '长治市', abbr: '晋', level: '地级市', areaCode: '0355', zipCode: '046000' },
  { code: '140500', province: '山西省', city: '晋城市', abbr: '晋', level: '地级市', areaCode: '0356', zipCode: '048000' },
  { code: '140600', province: '山西省', city: '朔州市', abbr: '晋', level: '地级市', areaCode: '0349', zipCode: '036000' },
  { code: '140700', province: '山西省', city: '晋中市', abbr: '晋', level: '地级市', areaCode: '0354', zipCode: '030600' },
  { code: '140800', province: '山西省', city: '运城市', abbr: '晋', level: '地级市', areaCode: '0359', zipCode: '044000' },
  { code: '140900', province: '山西省', city: '忻州市', abbr: '晋', level: '地级市', areaCode: '0350', zipCode: '034000' },
  { code: '141000', province: '山西省', city: '临汾市', abbr: '晋', level: '地级市', areaCode: '0357', zipCode: '041000' },
  { code: '141100', province: '山西省', city: '吕梁市', abbr: '晋', level: '地级市', areaCode: '0358', zipCode: '033000' },

  // 内蒙古自治区
  { code: '150100', province: '内蒙古自治区', city: '呼和浩特市', abbr: '蒙', level: '省会', areaCode: '0471', zipCode: '010000' },
  { code: '150200', province: '内蒙古自治区', city: '包头市', abbr: '蒙', level: '地级市', areaCode: '0472', zipCode: '014000' },
  { code: '150300', province: '内蒙古自治区', city: '乌海市', abbr: '蒙', level: '地级市', areaCode: '0473', zipCode: '016000' },
  { code: '150400', province: '内蒙古自治区', city: '赤峰市', abbr: '蒙', level: '地级市', areaCode: '0476', zipCode: '024000' },
  { code: '150500', province: '内蒙古自治区', city: '通辽市', abbr: '蒙', level: '地级市', areaCode: '0475', zipCode: '028000' },
  { code: '150600', province: '内蒙古自治区', city: '鄂尔多斯市', abbr: '蒙', level: '地级市', areaCode: '0477', zipCode: '017000' },
  { code: '150700', province: '内蒙古自治区', city: '呼伦贝尔市', abbr: '蒙', level: '地级市', areaCode: '0470', zipCode: '021000' },
  { code: '150800', province: '内蒙古自治区', city: '巴彦淖尔市', abbr: '蒙', level: '地级市', areaCode: '0478', zipCode: '015000' },
  { code: '150900', province: '内蒙古自治区', city: '乌兰察布市', abbr: '蒙', level: '地级市', areaCode: '0474', zipCode: '012000' },
  { code: '152200', province: '内蒙古自治区', city: '兴安盟', abbr: '蒙', level: '盟', areaCode: '0482', zipCode: '137400' },
  { code: '152500', province: '内蒙古自治区', city: '锡林郭勒盟', abbr: '蒙', level: '盟', areaCode: '0479', zipCode: '026000' },
  { code: '152900', province: '内蒙古自治区', city: '阿拉善盟', abbr: '蒙', level: '盟', areaCode: '0483', zipCode: '750300' },

  // 辽宁省
  { code: '210100', province: '辽宁省', city: '沈阳市', abbr: '辽', level: '省会', areaCode: '024', zipCode: '110000' },
  { code: '210200', province: '辽宁省', city: '大连市', abbr: '辽', level: '地级市', areaCode: '0411', zipCode: '116000' },
  { code: '210300', province: '辽宁省', city: '鞍山市', abbr: '辽', level: '地级市', areaCode: '0412', zipCode: '114000' },
  { code: '210400', province: '辽宁省', city: '抚顺市', abbr: '辽', level: '地级市', areaCode: '024', zipCode: '113000' },
  { code: '210500', province: '辽宁省', city: '本溪市', abbr: '辽', level: '地级市', areaCode: '024', zipCode: '117000' },
  { code: '210600', province: '辽宁省', city: '丹东市', abbr: '辽', level: '地级市', areaCode: '0415', zipCode: '118000' },
  { code: '210700', province: '辽宁省', city: '锦州市', abbr: '辽', level: '地级市', areaCode: '0416', zipCode: '121000' },
  { code: '210800', province: '辽宁省', city: '营口市', abbr: '辽', level: '地级市', areaCode: '0417', zipCode: '115000' },
  { code: '210900', province: '辽宁省', city: '阜新市', abbr: '辽', level: '地级市', areaCode: '0418', zipCode: '123000' },
  { code: '211000', province: '辽宁省', city: '辽阳市', abbr: '辽', level: '地级市', areaCode: '0419', zipCode: '111000' },
  { code: '211100', province: '辽宁省', city: '盘锦市', abbr: '辽', level: '地级市', areaCode: '0427', zipCode: '124000' },
  { code: '211200', province: '辽宁省', city: '铁岭市', abbr: '辽', level: '地级市', areaCode: '024', zipCode: '112000' },
  { code: '211300', province: '辽宁省', city: '朝阳市', abbr: '辽', level: '地级市', areaCode: '0421', zipCode: '122000' },
  { code: '211400', province: '辽宁省', city: '葫芦岛市', abbr: '辽', level: '地级市', areaCode: '0429', zipCode: '125000' },

  // 吉林省
  { code: '220100', province: '吉林省', city: '长春市', abbr: '吉', level: '省会', areaCode: '0431', zipCode: '130000' },
  { code: '220200', province: '吉林省', city: '吉林市', abbr: '吉', level: '地级市', areaCode: '0432', zipCode: '132000' },
  { code: '220300', province: '吉林省', city: '四平市', abbr: '吉', level: '地级市', areaCode: '0434', zipCode: '136000' },
  { code: '220400', province: '吉林省', city: '辽源市', abbr: '吉', level: '地级市', areaCode: '0437', zipCode: '136200' },
  { code: '220500', province: '吉林省', city: '通化市', abbr: '吉', level: '地级市', areaCode: '0435', zipCode: '134000' },
  { code: '220600', province: '吉林省', city: '白山市', abbr: '吉', level: '地级市', areaCode: '0439', zipCode: '134300' },
  { code: '220700', province: '吉林省', city: '松原市', abbr: '吉', level: '地级市', areaCode: '0438', zipCode: '138000' },
  { code: '220800', province: '吉林省', city: '白城市', abbr: '吉', level: '地级市', areaCode: '0436', zipCode: '137000' },
  { code: '222400', province: '吉林省', city: '延边朝鲜族自治州', abbr: '吉', level: '自治州', areaCode: '0433', zipCode: '133000' },

  // 黑龙江省
  { code: '230100', province: '黑龙江省', city: '哈尔滨市', abbr: '黑', level: '省会', areaCode: '0451', zipCode: '150000' },
  { code: '230200', province: '黑龙江省', city: '齐齐哈尔市', abbr: '黑', level: '地级市', areaCode: '0452', zipCode: '161000' },
  { code: '230300', province: '黑龙江省', city: '鸡西市', abbr: '黑', level: '地级市', areaCode: '0467', zipCode: '158100' },
  { code: '230400', province: '黑龙江省', city: '鹤岗市', abbr: '黑', level: '地级市', areaCode: '0468', zipCode: '154100' },
  { code: '230500', province: '黑龙江省', city: '双鸭山市', abbr: '黑', level: '地级市', areaCode: '0469', zipCode: '155100' },
  { code: '230600', province: '黑龙江省', city: '大庆市', abbr: '黑', level: '地级市', areaCode: '0459', zipCode: '163000' },
  { code: '230700', province: '黑龙江省', city: '伊春市', abbr: '黑', level: '地级市', areaCode: '0458', zipCode: '153000' },
  { code: '230800', province: '黑龙江省', city: '佳木斯市', abbr: '黑', level: '地级市', areaCode: '0454', zipCode: '154000' },
  { code: '230900', province: '黑龙江省', city: '七台河市', abbr: '黑', level: '地级市', areaCode: '0464', zipCode: '154600' },
  { code: '231000', province: '黑龙江省', city: '牡丹江市', abbr: '黑', level: '地级市', areaCode: '0453', zipCode: '157000' },
  { code: '231100', province: '黑龙江省', city: '黑河市', abbr: '黑', level: '地级市', areaCode: '0456', zipCode: '164300' },
  { code: '231200', province: '黑龙江省', city: '绥化市', abbr: '黑', level: '地级市', areaCode: '0455', zipCode: '152000' },
  { code: '232700', province: '黑龙江省', city: '大兴安岭地区', abbr: '黑', level: '地区', areaCode: '0457', zipCode: '165000' },

  // 江苏省
  { code: '320100', province: '江苏省', city: '南京市', abbr: '苏', level: '省会', areaCode: '025', zipCode: '210000' },
  { code: '320200', province: '江苏省', city: '无锡市', abbr: '苏', level: '地级市', areaCode: '0510', zipCode: '214000' },
  { code: '320300', province: '江苏省', city: '徐州市', abbr: '苏', level: '地级市', areaCode: '0516', zipCode: '221000' },
  { code: '320400', province: '江苏省', city: '常州市', abbr: '苏', level: '地级市', areaCode: '0519', zipCode: '213000' },
  { code: '320500', province: '江苏省', city: '苏州市', abbr: '苏', level: '地级市', areaCode: '0512', zipCode: '215000' },
  { code: '320600', province: '江苏省', city: '南通市', abbr: '苏', level: '地级市', areaCode: '0513', zipCode: '226000' },
  { code: '320700', province: '江苏省', city: '连云港市', abbr: '苏', level: '地级市', areaCode: '0518', zipCode: '222000' },
  { code: '320800', province: '江苏省', city: '淮安市', abbr: '苏', level: '地级市', areaCode: '0517', zipCode: '223001' },
  { code: '320900', province: '江苏省', city: '盐城市', abbr: '苏', level: '地级市', areaCode: '0515', zipCode: '224000' },
  { code: '321000', province: '江苏省', city: '扬州市', abbr: '苏', level: '地级市', areaCode: '0514', zipCode: '225000' },
  { code: '321100', province: '江苏省', city: '镇江市', abbr: '苏', level: '地级市', areaCode: '0511', zipCode: '212000' },
  { code: '321200', province: '江苏省', city: '泰州市', abbr: '苏', level: '地级市', areaCode: '0523', zipCode: '225300' },
  { code: '321300', province: '江苏省', city: '宿迁市', abbr: '苏', level: '地级市', areaCode: '0527', zipCode: '223800' },

  // 浙江省
  { code: '330100', province: '浙江省', city: '杭州市', abbr: '浙', level: '省会', areaCode: '0571', zipCode: '310000' },
  { code: '330200', province: '浙江省', city: '宁波市', abbr: '浙', level: '地级市', areaCode: '0574', zipCode: '315000' },
  { code: '330300', province: '浙江省', city: '温州市', abbr: '浙', level: '地级市', areaCode: '0577', zipCode: '325000' },
  { code: '330400', province: '浙江省', city: '嘉兴市', abbr: '浙', level: '地级市', areaCode: '0573', zipCode: '314000' },
  { code: '330500', province: '浙江省', city: '湖州市', abbr: '浙', level: '地级市', areaCode: '0572', zipCode: '313000' },
  { code: '330600', province: '浙江省', city: '绍兴市', abbr: '浙', level: '地级市', areaCode: '0575', zipCode: '312000' },
  { code: '330700', province: '浙江省', city: '金华市', abbr: '浙', level: '地级市', areaCode: '0579', zipCode: '321000' },
  { code: '330800', province: '浙江省', city: '衢州市', abbr: '浙', level: '地级市', areaCode: '0570', zipCode: '324000' },
  { code: '330900', province: '浙江省', city: '舟山市', abbr: '浙', level: '地级市', areaCode: '0580', zipCode: '316000' },
  { code: '331000', province: '浙江省', city: '台州市', abbr: '浙', level: '地级市', areaCode: '0576', zipCode: '318000' },
  { code: '331100', province: '浙江省', city: '丽水市', abbr: '浙', level: '地级市', areaCode: '0578', zipCode: '323000' },

  // 安徽省
  { code: '340100', province: '安徽省', city: '合肥市', abbr: '皖', level: '省会', areaCode: '0551', zipCode: '230000' },
  { code: '340200', province: '安徽省', city: '芜湖市', abbr: '皖', level: '地级市', areaCode: '0553', zipCode: '241000' },
  { code: '340300', province: '安徽省', city: '蚌埠市', abbr: '皖', level: '地级市', areaCode: '0552', zipCode: '233000' },
  { code: '340400', province: '安徽省', city: '淮南市', abbr: '皖', level: '地级市', areaCode: '0554', zipCode: '232000' },
  { code: '340500', province: '安徽省', city: '马鞍山市', abbr: '皖', level: '地级市', areaCode: '0555', zipCode: '243000' },
  { code: '340600', province: '安徽省', city: '淮北市', abbr: '皖', level: '地级市', areaCode: '0561', zipCode: '235000' },
  { code: '340700', province: '安徽省', city: '铜陵市', abbr: '皖', level: '地级市', areaCode: '0562', zipCode: '244000' },
  { code: '340800', province: '安徽省', city: '安庆市', abbr: '皖', level: '地级市', areaCode: '0556', zipCode: '246000' },
  { code: '341000', province: '安徽省', city: '黄山市', abbr: '皖', level: '地级市', areaCode: '0559', zipCode: '245000' },
  { code: '341100', province: '安徽省', city: '滁州市', abbr: '皖', level: '地级市', areaCode: '0550', zipCode: '239000' },
  { code: '341200', province: '安徽省', city: '阜阳市', abbr: '皖', level: '地级市', areaCode: '0558', zipCode: '236000' },
  { code: '341300', province: '安徽省', city: '宿州市', abbr: '皖', level: '地级市', areaCode: '0557', zipCode: '234000' },
  { code: '341500', province: '安徽省', city: '六安市', abbr: '皖', level: '地级市', areaCode: '0564', zipCode: '237000' },
  { code: '341600', province: '安徽省', city: '亳州市', abbr: '皖', level: '地级市', areaCode: '0558', zipCode: '236800' },
  { code: '341700', province: '安徽省', city: '池州市', abbr: '皖', level: '地级市', areaCode: '0566', zipCode: '247100' },
  { code: '341800', province: '安徽省', city: '宣城市', abbr: '皖', level: '地级市', areaCode: '0563', zipCode: '242000' },

  // 福建省
  { code: '350100', province: '福建省', city: '福州市', abbr: '闽', level: '省会', areaCode: '0591', zipCode: '350000' },
  { code: '350200', province: '福建省', city: '厦门市', abbr: '闽', level: '地级市', areaCode: '0592', zipCode: '361000' },
  { code: '350300', province: '福建省', city: '莆田市', abbr: '闽', level: '地级市', areaCode: '0594', zipCode: '351100' },
  { code: '350400', province: '福建省', city: '三明市', abbr: '闽', level: '地级市', areaCode: '0598', zipCode: '365000' },
  { code: '350500', province: '福建省', city: '泉州市', abbr: '闽', level: '地级市', areaCode: '0595', zipCode: '362000' },
  { code: '350600', province: '福建省', city: '漳州市', abbr: '闽', level: '地级市', areaCode: '0596', zipCode: '363000' },
  { code: '350700', province: '福建省', city: '南平市', abbr: '闽', level: '地级市', areaCode: '0599', zipCode: '353000' },
  { code: '350800', province: '福建省', city: '龙岩市', abbr: '闽', level: '地级市', areaCode: '0597', zipCode: '364000' },
  { code: '350900', province: '福建省', city: '宁德市', abbr: '闽', level: '地级市', areaCode: '0593', zipCode: '352100' },

  // 江西省
  { code: '360100', province: '江西省', city: '南昌市', abbr: '赣', level: '省会', areaCode: '0791', zipCode: '330000' },
  { code: '360200', province: '江西省', city: '景德镇市', abbr: '赣', level: '地级市', areaCode: '0798', zipCode: '333000' },
  { code: '360300', province: '江西省', city: '萍乡市', abbr: '赣', level: '地级市', areaCode: '0799', zipCode: '337000' },
  { code: '360400', province: '江西省', city: '九江市', abbr: '赣', level: '地级市', areaCode: '0792', zipCode: '332000' },
  { code: '360500', province: '江西省', city: '新余市', abbr: '赣', level: '地级市', areaCode: '0790', zipCode: '338000' },
  { code: '360600', province: '江西省', city: '鹰潭市', abbr: '赣', level: '地级市', areaCode: '0701', zipCode: '335000' },
  { code: '360700', province: '江西省', city: '赣州市', abbr: '赣', level: '地级市', areaCode: '0797', zipCode: '341000' },
  { code: '360800', province: '江西省', city: '吉安市', abbr: '赣', level: '地级市', areaCode: '0796', zipCode: '343000' },
  { code: '360900', province: '江西省', city: '宜春市', abbr: '赣', level: '地级市', areaCode: '0795', zipCode: '336000' },
  { code: '361000', province: '江西省', city: '抚州市', abbr: '赣', level: '地级市', areaCode: '0794', zipCode: '344000' },
  { code: '361100', province: '江西省', city: '上饶市', abbr: '赣', level: '地级市', areaCode: '0793', zipCode: '334000' },

  // 山东省
  { code: '370100', province: '山东省', city: '济南市', abbr: '鲁', level: '省会', areaCode: '0531', zipCode: '250000' },
  { code: '370200', province: '山东省', city: '青岛市', abbr: '鲁', level: '地级市', areaCode: '0532', zipCode: '266000' },
  { code: '370300', province: '山东省', city: '淄博市', abbr: '鲁', level: '地级市', areaCode: '0533', zipCode: '255000' },
  { code: '370400', province: '山东省', city: '枣庄市', abbr: '鲁', level: '地级市', areaCode: '0632', zipCode: '277100' },
  { code: '370500', province: '山东省', city: '东营市', abbr: '鲁', level: '地级市', areaCode: '0546', zipCode: '257000' },
  { code: '370600', province: '山东省', city: '烟台市', abbr: '鲁', level: '地级市', areaCode: '0535', zipCode: '264000' },
  { code: '370700', province: '山东省', city: '潍坊市', abbr: '鲁', level: '地级市', areaCode: '0536', zipCode: '261000' },
  { code: '370800', province: '山东省', city: '济宁市', abbr: '鲁', level: '地级市', areaCode: '0537', zipCode: '272000' },
  { code: '370900', province: '山东省', city: '泰安市', abbr: '鲁', level: '地级市', areaCode: '0538', zipCode: '271000' },
  { code: '371000', province: '山东省', city: '威海市', abbr: '鲁', level: '地级市', areaCode: '0631', zipCode: '264200' },
  { code: '371100', province: '山东省', city: '日照市', abbr: '鲁', level: '地级市', areaCode: '0633', zipCode: '276800' },
  { code: '371300', province: '山东省', city: '临沂市', abbr: '鲁', level: '地级市', areaCode: '0539', zipCode: '276000' },
  { code: '371400', province: '山东省', city: '德州市', abbr: '鲁', level: '地级市', areaCode: '0534', zipCode: '253000' },
  { code: '371500', province: '山东省', city: '聊城市', abbr: '鲁', level: '地级市', areaCode: '0635', zipCode: '252000' },
  { code: '371600', province: '山东省', city: '滨州市', abbr: '鲁', level: '地级市', areaCode: '0543', zipCode: '256600' },
  { code: '371700', province: '山东省', city: '菏泽市', abbr: '鲁', level: '地级市', areaCode: '0530', zipCode: '274000' },

  // 河南省
  { code: '410100', province: '河南省', city: '郑州市', abbr: '豫', level: '省会', areaCode: '0371', zipCode: '450000' },
  { code: '410200', province: '河南省', city: '开封市', abbr: '豫', level: '地级市', areaCode: '0371', zipCode: '475000' },
  { code: '410300', province: '河南省', city: '洛阳市', abbr: '豫', level: '地级市', areaCode: '0379', zipCode: '471000' },
  { code: '410400', province: '河南省', city: '平顶山市', abbr: '豫', level: '地级市', areaCode: '0375', zipCode: '467000' },
  { code: '410500', province: '河南省', city: '安阳市', abbr: '豫', level: '地级市', areaCode: '0372', zipCode: '455000' },
  { code: '410600', province: '河南省', city: '鹤壁市', abbr: '豫', level: '地级市', areaCode: '0392', zipCode: '458000' },
  { code: '410700', province: '河南省', city: '新乡市', abbr: '豫', level: '地级市', areaCode: '0373', zipCode: '453000' },
  { code: '410800', province: '河南省', city: '焦作市', abbr: '豫', level: '地级市', areaCode: '0391', zipCode: '454000' },
  { code: '410900', province: '河南省', city: '濮阳市', abbr: '豫', level: '地级市', areaCode: '0393', zipCode: '457000' },
  { code: '411000', province: '河南省', city: '许昌市', abbr: '豫', level: '地级市', areaCode: '0374', zipCode: '461000' },
  { code: '411100', province: '河南省', city: '漯河市', abbr: '豫', level: '地级市', areaCode: '0395', zipCode: '462000' },
  { code: '411200', province: '河南省', city: '三门峡市', abbr: '豫', level: '地级市', areaCode: '0398', zipCode: '472000' },
  { code: '411300', province: '河南省', city: '南阳市', abbr: '豫', level: '地级市', areaCode: '0377', zipCode: '473000' },
  { code: '411400', province: '河南省', city: '商丘市', abbr: '豫', level: '地级市', areaCode: '0370', zipCode: '476000' },
  { code: '411500', province: '河南省', city: '信阳市', abbr: '豫', level: '地级市', areaCode: '0376', zipCode: '464000' },
  { code: '411600', province: '河南省', city: '周口市', abbr: '豫', level: '地级市', areaCode: '0394', zipCode: '466000' },
  { code: '411700', province: '河南省', city: '驻马店市', abbr: '豫', level: '地级市', areaCode: '0396', zipCode: '463000' },
  { code: '419001', province: '河南省', city: '济源市', abbr: '豫', level: '省直辖', areaCode: '0391', zipCode: '459000' },

  // 湖北省
  { code: '420100', province: '湖北省', city: '武汉市', abbr: '鄂', level: '省会', areaCode: '027', zipCode: '430000' },
  { code: '420200', province: '湖北省', city: '黄石市', abbr: '鄂', level: '地级市', areaCode: '0714', zipCode: '435000' },
  { code: '420300', province: '湖北省', city: '十堰市', abbr: '鄂', level: '地级市', areaCode: '0719', zipCode: '442000' },
  { code: '420500', province: '湖北省', city: '宜昌市', abbr: '鄂', level: '地级市', areaCode: '0717', zipCode: '443000' },
  { code: '420600', province: '湖北省', city: '襄阳市', abbr: '鄂', level: '地级市', areaCode: '0710', zipCode: '441000' },
  { code: '420700', province: '湖北省', city: '鄂州市', abbr: '鄂', level: '地级市', areaCode: '027', zipCode: '436000' },
  { code: '420800', province: '湖北省', city: '荆门市', abbr: '鄂', level: '地级市', areaCode: '0724', zipCode: '448000' },
  { code: '420900', province: '湖北省', city: '孝感市', abbr: '鄂', level: '地级市', areaCode: '0712', zipCode: '432000' },
  { code: '421000', province: '湖北省', city: '荆州市', abbr: '鄂', level: '地级市', areaCode: '0716', zipCode: '434000' },
  { code: '421100', province: '湖北省', city: '黄冈市', abbr: '鄂', level: '地级市', areaCode: '0713', zipCode: '438000' },
  { code: '421200', province: '湖北省', city: '咸宁市', abbr: '鄂', level: '地级市', areaCode: '0715', zipCode: '437000' },
  { code: '421300', province: '湖北省', city: '随州市', abbr: '鄂', level: '地级市', areaCode: '0722', zipCode: '441300' },
  { code: '422800', province: '湖北省', city: '恩施土家族苗族自治州', abbr: '鄂', level: '自治州', areaCode: '0718', zipCode: '445000' },
  { code: '429004', province: '湖北省', city: '仙桃市', abbr: '鄂', level: '省直辖', areaCode: '0728', zipCode: '433000' },
  { code: '429005', province: '湖北省', city: '潜江市', abbr: '鄂', level: '省直辖', areaCode: '0728', zipCode: '433100' },
  { code: '429006', province: '湖北省', city: '天门市', abbr: '鄂', level: '省直辖', areaCode: '0728', zipCode: '431700' },
  { code: '429021', province: '湖北省', city: '神农架林区', abbr: '鄂', level: '省直辖', areaCode: '0719', zipCode: '442400' },

  // 湖南省
  { code: '430100', province: '湖南省', city: '长沙市', abbr: '湘', level: '省会', areaCode: '0731', zipCode: '410000' },
  { code: '430200', province: '湖南省', city: '株洲市', abbr: '湘', level: '地级市', areaCode: '0731', zipCode: '412000' },
  { code: '430300', province: '湖南省', city: '湘潭市', abbr: '湘', level: '地级市', areaCode: '0731', zipCode: '411100' },
  { code: '430400', province: '湖南省', city: '衡阳市', abbr: '湘', level: '地级市', areaCode: '0734', zipCode: '421000' },
  { code: '430500', province: '湖南省', city: '邵阳市', abbr: '湘', level: '地级市', areaCode: '0739', zipCode: '422000' },
  { code: '430600', province: '湖南省', city: '岳阳市', abbr: '湘', level: '地级市', areaCode: '0730', zipCode: '414000' },
  { code: '430700', province: '湖南省', city: '常德市', abbr: '湘', level: '地级市', areaCode: '0736', zipCode: '415000' },
  { code: '430800', province: '湖南省', city: '张家界市', abbr: '湘', level: '地级市', areaCode: '0744', zipCode: '427000' },
  { code: '430900', province: '湖南省', city: '益阳市', abbr: '湘', level: '地级市', areaCode: '0737', zipCode: '413000' },
  { code: '431000', province: '湖南省', city: '郴州市', abbr: '湘', level: '地级市', areaCode: '0735', zipCode: '423000' },
  { code: '431100', province: '湖南省', city: '永州市', abbr: '湘', level: '地级市', areaCode: '0746', zipCode: '425000' },
  { code: '431200', province: '湖南省', city: '怀化市', abbr: '湘', level: '地级市', areaCode: '0745', zipCode: '418000' },
  { code: '431300', province: '湖南省', city: '娄底市', abbr: '湘', level: '地级市', areaCode: '0738', zipCode: '417000' },
  { code: '433100', province: '湖南省', city: '湘西土家族苗族自治州', abbr: '湘', level: '自治州', areaCode: '0743', zipCode: '416000' },

  // 广东省
  { code: '440100', province: '广东省', city: '广州市', abbr: '粤', level: '省会', areaCode: '020', zipCode: '510000' },
  { code: '440200', province: '广东省', city: '韶关市', abbr: '粤', level: '地级市', areaCode: '0751', zipCode: '512000' },
  { code: '440300', province: '广东省', city: '深圳市', abbr: '粤', level: '地级市', areaCode: '0755', zipCode: '518000' },
  { code: '440400', province: '广东省', city: '珠海市', abbr: '粤', level: '地级市', areaCode: '0756', zipCode: '519000' },
  { code: '440500', province: '广东省', city: '汕头市', abbr: '粤', level: '地级市', areaCode: '0754', zipCode: '515000' },
  { code: '440600', province: '广东省', city: '佛山市', abbr: '粤', level: '地级市', areaCode: '0757', zipCode: '528000' },
  { code: '440700', province: '广东省', city: '江门市', abbr: '粤', level: '地级市', areaCode: '0750', zipCode: '529000' },
  { code: '440800', province: '广东省', city: '湛江市', abbr: '粤', level: '地级市', areaCode: '0759', zipCode: '524000' },
  { code: '440900', province: '广东省', city: '茂名市', abbr: '粤', level: '地级市', areaCode: '0668', zipCode: '525000' },
  { code: '441200', province: '广东省', city: '肇庆市', abbr: '粤', level: '地级市', areaCode: '0758', zipCode: '526000' },
  { code: '441300', province: '广东省', city: '惠州市', abbr: '粤', level: '地级市', areaCode: '0752', zipCode: '516000' },
  { code: '441400', province: '广东省', city: '梅州市', abbr: '粤', level: '地级市', areaCode: '0753', zipCode: '514000' },
  { code: '441500', province: '广东省', city: '汕尾市', abbr: '粤', level: '地级市', areaCode: '0660', zipCode: '516600' },
  { code: '441600', province: '广东省', city: '河源市', abbr: '粤', level: '地级市', areaCode: '0762', zipCode: '517000' },
  { code: '441700', province: '广东省', city: '阳江市', abbr: '粤', level: '地级市', areaCode: '0662', zipCode: '529500' },
  { code: '441800', province: '广东省', city: '清远市', abbr: '粤', level: '地级市', areaCode: '0763', zipCode: '511500' },
  { code: '441900', province: '广东省', city: '东莞市', abbr: '粤', level: '地级市', areaCode: '0769', zipCode: '523000' },
  { code: '442000', province: '广东省', city: '中山市', abbr: '粤', level: '地级市', areaCode: '0760', zipCode: '528400' },
  { code: '445100', province: '广东省', city: '潮州市', abbr: '粤', level: '地级市', areaCode: '0768', zipCode: '521000' },
  { code: '445200', province: '广东省', city: '揭阳市', abbr: '粤', level: '地级市', areaCode: '0663', zipCode: '522000' },
  { code: '445300', province: '广东省', city: '云浮市', abbr: '粤', level: '地级市', areaCode: '0766', zipCode: '527300' },

  // 广西壮族自治区
  { code: '450100', province: '广西壮族自治区', city: '南宁市', abbr: '桂', level: '省会', areaCode: '0771', zipCode: '530000' },
  { code: '450200', province: '广西壮族自治区', city: '柳州市', abbr: '桂', level: '地级市', areaCode: '0772', zipCode: '545000' },
  { code: '450300', province: '广西壮族自治区', city: '桂林市', abbr: '桂', level: '地级市', areaCode: '0773', zipCode: '541000' },
  { code: '450400', province: '广西壮族自治区', city: '梧州市', abbr: '桂', level: '地级市', areaCode: '0774', zipCode: '543000' },
  { code: '450500', province: '广西壮族自治区', city: '北海市', abbr: '桂', level: '地级市', areaCode: '0779', zipCode: '536000' },
  { code: '450600', province: '广西壮族自治区', city: '防城港市', abbr: '桂', level: '地级市', areaCode: '0770', zipCode: '538000' },
  { code: '450700', province: '广西壮族自治区', city: '钦州市', abbr: '桂', level: '地级市', areaCode: '0777', zipCode: '535000' },
  { code: '450800', province: '广西壮族自治区', city: '贵港市', abbr: '桂', level: '地级市', areaCode: '0775', zipCode: '537100' },
  { code: '450900', province: '广西壮族自治区', city: '玉林市', abbr: '桂', level: '地级市', areaCode: '0775', zipCode: '537000' },
  { code: '451000', province: '广西壮族自治区', city: '百色市', abbr: '桂', level: '地级市', areaCode: '0776', zipCode: '533000' },
  { code: '451100', province: '广西壮族自治区', city: '贺州市', abbr: '桂', level: '地级市', areaCode: '0774', zipCode: '542800' },
  { code: '451200', province: '广西壮族自治区', city: '河池市', abbr: '桂', level: '地级市', areaCode: '0778', zipCode: '547000' },
  { code: '451300', province: '广西壮族自治区', city: '来宾市', abbr: '桂', level: '地级市', areaCode: '0772', zipCode: '546100' },
  { code: '451400', province: '广西壮族自治区', city: '崇左市', abbr: '桂', level: '地级市', areaCode: '0771', zipCode: '532200' },

  // 海南省
  { code: '460100', province: '海南省', city: '海口市', abbr: '琼', level: '省会', areaCode: '0898', zipCode: '570100' },
  { code: '460200', province: '海南省', city: '三亚市', abbr: '琼', level: '地级市', areaCode: '0898', zipCode: '572000' },
  { code: '460300', province: '海南省', city: '三沙市', abbr: '琼', level: '地级市', areaCode: '0898', zipCode: '573199' },
  { code: '460400', province: '海南省', city: '儋州市', abbr: '琼', level: '地级市', areaCode: '0898', zipCode: '571700' },

  // 四川省
  { code: '510100', province: '四川省', city: '成都市', abbr: '川', level: '省会', areaCode: '028', zipCode: '610000' },
  { code: '510300', province: '四川省', city: '自贡市', abbr: '川', level: '地级市', areaCode: '0813', zipCode: '643000' },
  { code: '510400', province: '四川省', city: '攀枝花市', abbr: '川', level: '地级市', areaCode: '0812', zipCode: '617000' },
  { code: '510500', province: '四川省', city: '泸州市', abbr: '川', level: '地级市', areaCode: '0830', zipCode: '646000' },
  { code: '510600', province: '四川省', city: '德阳市', abbr: '川', level: '地级市', areaCode: '0838', zipCode: '618000' },
  { code: '510700', province: '四川省', city: '绵阳市', abbr: '川', level: '地级市', areaCode: '0816', zipCode: '621000' },
  { code: '510800', province: '四川省', city: '广元市', abbr: '川', level: '地级市', areaCode: '0839', zipCode: '628000' },
  { code: '510900', province: '四川省', city: '遂宁市', abbr: '川', level: '地级市', areaCode: '0825', zipCode: '629000' },
  { code: '511000', province: '四川省', city: '内江市', abbr: '川', level: '地级市', areaCode: '0832', zipCode: '641000' },
  { code: '511100', province: '四川省', city: '乐山市', abbr: '川', level: '地级市', areaCode: '0833', zipCode: '614000' },
  { code: '511300', province: '四川省', city: '南充市', abbr: '川', level: '地级市', areaCode: '0817', zipCode: '637000' },
  { code: '511400', province: '四川省', city: '眉山市', abbr: '川', level: '地级市', areaCode: '028', zipCode: '620010' },
  { code: '511500', province: '四川省', city: '宜宾市', abbr: '川', level: '地级市', areaCode: '0831', zipCode: '644000' },
  { code: '511600', province: '四川省', city: '广安市', abbr: '川', level: '地级市', areaCode: '0826', zipCode: '638000' },
  { code: '511700', province: '四川省', city: '达州市', abbr: '川', level: '地级市', areaCode: '0818', zipCode: '635000' },
  { code: '511800', province: '四川省', city: '雅安市', abbr: '川', level: '地级市', areaCode: '0835', zipCode: '625000' },
  { code: '511900', province: '四川省', city: '巴中市', abbr: '川', level: '地级市', areaCode: '0827', zipCode: '636000' },
  { code: '512000', province: '四川省', city: '资阳市', abbr: '川', level: '地级市', areaCode: '028', zipCode: '641300' },
  { code: '513200', province: '四川省', city: '阿坝藏族羌族自治州', abbr: '川', level: '自治州', areaCode: '0837', zipCode: '624000' },
  { code: '513300', province: '四川省', city: '甘孜藏族自治州', abbr: '川', level: '自治州', areaCode: '0836', zipCode: '626000' },
  { code: '513400', province: '四川省', city: '凉山彝族自治州', abbr: '川', level: '自治州', areaCode: '0834', zipCode: '615000' },

  // 贵州省
  { code: '520100', province: '贵州省', city: '贵阳市', abbr: '贵', level: '省会', areaCode: '0851', zipCode: '550000' },
  { code: '520200', province: '贵州省', city: '六盘水市', abbr: '贵', level: '地级市', areaCode: '0858', zipCode: '553000' },
  { code: '520300', province: '贵州省', city: '遵义市', abbr: '贵', level: '地级市', areaCode: '0851', zipCode: '563000' },
  { code: '520400', province: '贵州省', city: '安顺市', abbr: '贵', level: '地级市', areaCode: '0851', zipCode: '561000' },
  { code: '520500', province: '贵州省', city: '毕节市', abbr: '贵', level: '地级市', areaCode: '0857', zipCode: '551700' },
  { code: '520600', province: '贵州省', city: '铜仁市', abbr: '贵', level: '地级市', areaCode: '0856', zipCode: '554300' },
  { code: '522300', province: '贵州省', city: '黔西南布依族苗族自治州', abbr: '贵', level: '自治州', areaCode: '0859', zipCode: '562400' },
  { code: '522600', province: '贵州省', city: '黔东南苗族侗族自治州', abbr: '贵', level: '自治州', areaCode: '0855', zipCode: '556000' },
  { code: '522700', province: '贵州省', city: '黔南布依族苗族自治州', abbr: '贵', level: '自治州', areaCode: '0854', zipCode: '558000' },

  // 云南省
  { code: '530100', province: '云南省', city: '昆明市', abbr: '云', level: '省会', areaCode: '0871', zipCode: '650000' },
  { code: '530300', province: '云南省', city: '曲靖市', abbr: '云', level: '地级市', areaCode: '0874', zipCode: '655000' },
  { code: '530400', province: '云南省', city: '玉溪市', abbr: '云', level: '地级市', areaCode: '0877', zipCode: '653100' },
  { code: '530500', province: '云南省', city: '保山市', abbr: '云', level: '地级市', areaCode: '0875', zipCode: '678000' },
  { code: '530600', province: '云南省', city: '昭通市', abbr: '云', level: '地级市', areaCode: '0870', zipCode: '657000' },
  { code: '530700', province: '云南省', city: '丽江市', abbr: '云', level: '地级市', areaCode: '0888', zipCode: '674100' },
  { code: '530800', province: '云南省', city: '普洱市', abbr: '云', level: '地级市', areaCode: '0879', zipCode: '665000' },
  { code: '530900', province: '云南省', city: '临沧市', abbr: '云', level: '地级市', areaCode: '0883', zipCode: '677000' },
  { code: '532300', province: '云南省', city: '楚雄彝族自治州', abbr: '云', level: '自治州', areaCode: '0878', zipCode: '675000' },
  { code: '532500', province: '云南省', city: '红河哈尼族彝族自治州', abbr: '云', level: '自治州', areaCode: '0873', zipCode: '661100' },
  { code: '532600', province: '云南省', city: '文山壮族苗族自治州', abbr: '云', level: '自治州', areaCode: '0876', zipCode: '663000' },
  { code: '532800', province: '云南省', city: '西双版纳傣族自治州', abbr: '云', level: '自治州', areaCode: '0691', zipCode: '666100' },
  { code: '532900', province: '云南省', city: '大理白族自治州', abbr: '云', level: '自治州', areaCode: '0872', zipCode: '671000' },
  { code: '533100', province: '云南省', city: '德宏傣族景颇族自治州', abbr: '云', level: '自治州', areaCode: '0692', zipCode: '678400' },
  { code: '533300', province: '云南省', city: '怒江傈僳族自治州', abbr: '云', level: '自治州', areaCode: '0886', zipCode: '673100' },
  { code: '533400', province: '云南省', city: '迪庆藏族自治州', abbr: '云', level: '自治州', areaCode: '0887', zipCode: '674400' },

  // 西藏自治区
  { code: '540100', province: '西藏自治区', city: '拉萨市', abbr: '藏', level: '省会', areaCode: '0891', zipCode: '850000' },
  { code: '540200', province: '西藏自治区', city: '日喀则市', abbr: '藏', level: '地级市', areaCode: '0892', zipCode: '857000' },
  { code: '540300', province: '西藏自治区', city: '昌都市', abbr: '藏', level: '地级市', areaCode: '0895', zipCode: '854000' },
  { code: '540400', province: '西藏自治区', city: '林芝市', abbr: '藏', level: '地级市', areaCode: '0894', zipCode: '860000' },
  { code: '540500', province: '西藏自治区', city: '山南市', abbr: '藏', level: '地级市', areaCode: '0893', zipCode: '856000' },
  { code: '540600', province: '西藏自治区', city: '那曲市', abbr: '藏', level: '地级市', areaCode: '0896', zipCode: '852000' },
  { code: '542500', province: '西藏自治区', city: '阿里地区', abbr: '藏', level: '地区', areaCode: '0897', zipCode: '859000' },

  // 陕西省
  { code: '610100', province: '陕西省', city: '西安市', abbr: '陕', level: '省会', areaCode: '029', zipCode: '710000' },
  { code: '610200', province: '陕西省', city: '铜川市', abbr: '陕', level: '地级市', areaCode: '0919', zipCode: '727000' },
  { code: '610300', province: '陕西省', city: '宝鸡市', abbr: '陕', level: '地级市', areaCode: '0917', zipCode: '721000' },
  { code: '610400', province: '陕西省', city: '咸阳市', abbr: '陕', level: '地级市', areaCode: '029', zipCode: '712000' },
  { code: '610500', province: '陕西省', city: '渭南市', abbr: '陕', level: '地级市', areaCode: '0913', zipCode: '714000' },
  { code: '610600', province: '陕西省', city: '延安市', abbr: '陕', level: '地级市', areaCode: '0911', zipCode: '716000' },
  { code: '610700', province: '陕西省', city: '汉中市', abbr: '陕', level: '地级市', areaCode: '0916', zipCode: '723000' },
  { code: '610800', province: '陕西省', city: '榆林市', abbr: '陕', level: '地级市', areaCode: '0912', zipCode: '719000' },
  { code: '610900', province: '陕西省', city: '安康市', abbr: '陕', level: '地级市', areaCode: '0915', zipCode: '725000' },
  { code: '611000', province: '陕西省', city: '商洛市', abbr: '陕', level: '地级市', areaCode: '0914', zipCode: '726000' },

  // 甘肃省
  { code: '620100', province: '甘肃省', city: '兰州市', abbr: '甘', level: '省会', areaCode: '0931', zipCode: '730000' },
  { code: '620200', province: '甘肃省', city: '嘉峪关市', abbr: '甘', level: '地级市', areaCode: '0937', zipCode: '735100' },
  { code: '620300', province: '甘肃省', city: '金昌市', abbr: '甘', level: '地级市', areaCode: '0935', zipCode: '737100' },
  { code: '620400', province: '甘肃省', city: '白银市', abbr: '甘', level: '地级市', areaCode: '0943', zipCode: '730900' },
  { code: '620500', province: '甘肃省', city: '天水市', abbr: '甘', level: '地级市', areaCode: '0938', zipCode: '741000' },
  { code: '620600', province: '甘肃省', city: '武威市', abbr: '甘', level: '地级市', areaCode: '0935', zipCode: '733000' },
  { code: '620700', province: '甘肃省', city: '张掖市', abbr: '甘', level: '地级市', areaCode: '0936', zipCode: '734000' },
  { code: '620800', province: '甘肃省', city: '平凉市', abbr: '甘', level: '地级市', areaCode: '0933', zipCode: '744000' },
  { code: '620900', province: '甘肃省', city: '酒泉市', abbr: '甘', level: '地级市', areaCode: '0937', zipCode: '735000' },
  { code: '621000', province: '甘肃省', city: '庆阳市', abbr: '甘', level: '地级市', areaCode: '0934', zipCode: '745000' },
  { code: '621100', province: '甘肃省', city: '定西市', abbr: '甘', level: '地级市', areaCode: '0932', zipCode: '743000' },
  { code: '621200', province: '甘肃省', city: '陇南市', abbr: '甘', level: '地级市', areaCode: '0939', zipCode: '746000' },
  { code: '622900', province: '甘肃省', city: '临夏回族自治州', abbr: '甘', level: '自治州', areaCode: '0930', zipCode: '731100' },
  { code: '623000', province: '甘肃省', city: '甘南藏族自治州', abbr: '甘', level: '自治州', areaCode: '0941', zipCode: '747000' },

  // 青海省
  { code: '630100', province: '青海省', city: '西宁市', abbr: '青', level: '省会', areaCode: '0971', zipCode: '810000' },
  { code: '630200', province: '青海省', city: '海东市', abbr: '青', level: '地级市', areaCode: '0972', zipCode: '810600' },
  { code: '632200', province: '青海省', city: '海北藏族自治州', abbr: '青', level: '自治州', areaCode: '0970', zipCode: '812200' },
  { code: '632300', province: '青海省', city: '黄南藏族自治州', abbr: '青', level: '自治州', areaCode: '0973', zipCode: '811300' },
  { code: '632500', province: '青海省', city: '海南藏族自治州', abbr: '青', level: '自治州', areaCode: '0974', zipCode: '813000' },
  { code: '632600', province: '青海省', city: '果洛藏族自治州', abbr: '青', level: '自治州', areaCode: '0975', zipCode: '814000' },
  { code: '632700', province: '青海省', city: '玉树藏族自治州', abbr: '青', level: '自治州', areaCode: '0976', zipCode: '815000' },
  { code: '632800', province: '青海省', city: '海西蒙古族藏族自治州', abbr: '青', level: '自治州', areaCode: '0977', zipCode: '817000' },

  // 宁夏回族自治区
  { code: '640100', province: '宁夏回族自治区', city: '银川市', abbr: '宁', level: '省会', areaCode: '0951', zipCode: '750000' },
  { code: '640200', province: '宁夏回族自治区', city: '石嘴山市', abbr: '宁', level: '地级市', areaCode: '0952', zipCode: '753000' },
  { code: '640300', province: '宁夏回族自治区', city: '吴忠市', abbr: '宁', level: '地级市', areaCode: '0953', zipCode: '751100' },
  { code: '640400', province: '宁夏回族自治区', city: '固原市', abbr: '宁', level: '地级市', areaCode: '0954', zipCode: '756000' },
  { code: '640500', province: '宁夏回族自治区', city: '中卫市', abbr: '宁', level: '地级市', areaCode: '0955', zipCode: '755000' },

  // 新疆维吾尔自治区
  { code: '650100', province: '新疆维吾尔自治区', city: '乌鲁木齐市', abbr: '新', level: '省会', areaCode: '0991', zipCode: '830000' },
  { code: '650200', province: '新疆维吾尔自治区', city: '克拉玛依市', abbr: '新', level: '地级市', areaCode: '0990', zipCode: '834000' },
  { code: '650400', province: '新疆维吾尔自治区', city: '吐鲁番市', abbr: '新', level: '地级市', areaCode: '0995', zipCode: '838000' },
  { code: '650500', province: '新疆维吾尔自治区', city: '哈密市', abbr: '新', level: '地级市', areaCode: '0902', zipCode: '839000' },
  { code: '652300', province: '新疆维吾尔自治区', city: '昌吉回族自治州', abbr: '新', level: '自治州', areaCode: '0994', zipCode: '831100' },
  { code: '652700', province: '新疆维吾尔自治区', city: '博尔塔拉蒙古自治州', abbr: '新', level: '自治州', areaCode: '0909', zipCode: '833400' },
  { code: '652800', province: '新疆维吾尔自治区', city: '巴音郭楞蒙古自治州', abbr: '新', level: '自治州', areaCode: '0996', zipCode: '841000' },
  { code: '652900', province: '新疆维吾尔自治区', city: '阿克苏地区', abbr: '新', level: '地区', areaCode: '0997', zipCode: '843000' },
  { code: '653000', province: '新疆维吾尔自治区', city: '克孜勒苏柯尔克孜自治州', abbr: '新', level: '自治州', areaCode: '0908', zipCode: '845350' },
  { code: '653100', province: '新疆维吾尔自治区', city: '喀什地区', abbr: '新', level: '地区', areaCode: '0998', zipCode: '844000' },
  { code: '653200', province: '新疆维吾尔自治区', city: '和田地区', abbr: '新', level: '地区', areaCode: '0903', zipCode: '848000' },
  { code: '654000', province: '新疆维吾尔自治区', city: '伊犁哈萨克自治州', abbr: '新', level: '自治州', areaCode: '0999', zipCode: '835000' },
  { code: '654200', province: '新疆维吾尔自治区', city: '塔城地区', abbr: '新', level: '地区', areaCode: '0901', zipCode: '834700' },
  { code: '654300', province: '新疆维吾尔自治区', city: '阿勒泰地区', abbr: '新', level: '地区', areaCode: '0906', zipCode: '836500' },
  { code: '659001', province: '新疆维吾尔自治区', city: '石河子市', abbr: '新', level: '省直辖', areaCode: '0993', zipCode: '832000' },

  // 港澳台
  { code: '810000', province: '香港特别行政区', city: '香港', abbr: '港', level: '港澳台', areaCode: '+852', zipCode: '999077' },
  { code: '820000', province: '澳门特别行政区', city: '澳门', abbr: '澳', level: '港澳台', areaCode: '+853', zipCode: '999078' },
  { code: '710000', province: '台湾省', city: '台北市', abbr: '台', level: '港澳台', areaCode: '+886', zipCode: '100' },
]

/** 全国地级及以上行政区划车牌号码简称映射（按 6 位行政编码） */
export const PLATE_CODE_MAP: Record<string, string> = {
  // 直辖市
  '110000': '京A/B/C/E/F/G/H/J/K/L/M/N/P/Q/Y',
  '120000': '津A/B/C/D/E/F/G/H/J/K/L/M/N/Q/R',
  '310000': '沪A/B/C/D/E/F/G/H/J/K/L/M/N/R',
  '500000': '渝A/B/C/D/F/G/H',

  // 河北省
  '130100': '冀A', '130200': '冀B', '130300': '冀C', '130400': '冀D',
  '130500': '冀E', '130600': '冀F', '130700': '冀G', '130800': '冀H',
  '130900': '冀J', '131000': '冀R', '131100': '冀T',

  // 山西省
  '140100': '晋A', '140200': '晋B', '140300': '晋C', '140400': '晋D',
  '140500': '晋E', '140600': '晋F', '140700': '晋K', '140800': '晋M',
  '140900': '晋H', '141000': '晋L', '141100': '晋J',

  // 内蒙古自治区
  '150100': '蒙A', '150200': '蒙B', '150300': '蒙C', '150400': '蒙D',
  '150500': '蒙G', '150600': '蒙K', '150700': '蒙E', '150800': '蒙L',
  '150900': '蒙J', '152200': '蒙F', '152500': '蒙H', '152900': '蒙M',

  // 辽宁省
  '210100': '辽A', '210200': '辽B', '210300': '辽C', '210400': '辽D',
  '210500': '辽E', '210600': '辽F', '210700': '辽G', '210800': '辽H',
  '210900': '辽J', '211000': '辽K', '211100': '辽L', '211200': '辽M',
  '211300': '辽N', '211400': '辽P',

  // 吉林省
  '220100': '吉A', '220200': '吉B', '220300': '吉C', '220400': '吉D',
  '220500': '吉E', '220600': '吉F', '220700': '吉J', '220800': '吉G',
  '222400': '吉H',

  // 黑龙江省
  '230100': '黑A', '230200': '黑B', '230300': '黑G', '230400': '黑H',
  '230500': '黑J', '230600': '黑E', '230700': '黑F', '230800': '黑D',
  '230900': '黑K', '231000': '黑C', '231100': '黑N', '231200': '黑M',
  '232700': '黑P',

  // 江苏省
  '320100': '苏A', '320200': '苏B', '320300': '苏C', '320400': '苏D',
  '320500': '苏E/U', '320600': '苏F', '320700': '苏G', '320800': '苏H',
  '320900': '苏J', '321000': '苏K', '321100': '苏L', '321200': '苏M',
  '321300': '苏N',

  // 浙江省
  '330100': '浙A', '330200': '浙B', '330300': '浙C', '330400': '浙F',
  '330500': '浙E', '330600': '浙D', '330700': '浙G', '330800': '浙H',
  '330900': '浙L', '331000': '浙J', '331100': '浙K',

  // 安徽省
  '340100': '皖A', '340200': '皖B', '340300': '皖C', '340400': '皖D',
  '340500': '皖E', '340600': '皖F', '340700': '皖G', '340800': '皖H',
  '341000': '皖J', '341100': '皖M', '341200': '皖K', '341300': '皖L',
  '341500': '皖N', '341600': '皖S', '341700': '皖R', '341800': '皖P',

  // 福建省
  '350100': '闽A', '350200': '闽D', '350300': '闽B', '350400': '闽G',
  '350500': '闽C', '350600': '闽E', '350700': '闽H', '350800': '闽F',
  '350900': '闽J',

  // 江西省
  '360100': '赣A/M', '360200': '赣H', '360300': '赣J', '360400': '赣G',
  '360500': '赣K', '360600': '赣L', '360700': '赣B', '360800': '赣D',
  '360900': '赣C', '361000': '赣F', '361100': '赣E',

  // 山东省
  '370100': '鲁A/S', '370200': '鲁B/U', '370300': '鲁C', '370400': '鲁D',
  '370500': '鲁E', '370600': '鲁F/Y', '370700': '鲁G/V', '370800': '鲁H',
  '370900': '鲁J', '371000': '鲁K', '371100': '鲁L', '371300': '鲁Q',
  '371400': '鲁N', '371500': '鲁P', '371600': '鲁M', '371700': '鲁R',

  // 河南省
  '410100': '豫A/V', '410200': '豫B', '410300': '豫C', '410400': '豫D',
  '410500': '豫E', '410600': '豫F', '410700': '豫G', '410800': '豫H',
  '410900': '豫J', '411000': '豫K', '411100': '豫L', '411200': '豫M',
  '411300': '豫R', '411400': '豫N', '411500': '豫S', '411600': '豫P',
  '411700': '豫Q', '419001': '豫U',

  // 湖北省
  '420100': '鄂A/W', '420200': '鄂B', '420300': '鄂C', '420500': '鄂E',
  '420600': '鄂F', '420700': '鄂G', '420800': '鄂H', '420900': '鄂K',
  '421000': '鄂D', '421100': '鄂J', '421200': '鄂L', '421300': '鄂S',
  '422800': '鄂Q', '429004': '鄂M', '429005': '鄂N', '429006': '鄂R',
  '429021': '鄂P',

  // 湖南省
  '430100': '湘A', '430200': '湘B', '430300': '湘C', '430400': '湘D',
  '430500': '湘E', '430600': '湘F', '430700': '湘J', '430800': '湘G',
  '430900': '湘H', '431000': '湘L', '431100': '湘M', '431200': '湘N',
  '431300': '湘K', '433100': '湘U',

  // 广东省
  '440100': '粤A', '440200': '粤F', '440300': '粤B', '440400': '粤C',
  '440500': '粤D', '440600': '粤E/X/Y', '440700': '粤J', '440800': '粤G',
  '440900': '粤K', '441200': '粤H', '441300': '粤L', '441400': '粤M',
  '441500': '粤N', '441600': '粤P', '441700': '粤Q', '441800': '粤R',
  '441900': '粤S', '442000': '粤T', '445100': '粤U', '445200': '粤V',
  '445300': '粤W',

  // 广西壮族自治区
  '450100': '桂A', '450200': '桂B', '450300': '桂C', '450400': '桂D',
  '450500': '桂E', '450600': '桂P', '450700': '桂N', '450800': '桂R',
  '450900': '桂K', '451000': '桂L', '451100': '桂J', '451200': '桂M',
  '451300': '桂G', '451400': '桂F',

  // 海南省
  '460100': '琼A', '460200': '琼B', '460300': '琼C', '460400': '琼F',

  // 四川省
  '510100': '川A/G', '510300': '川C', '510400': '川D', '510500': '川E',
  '510600': '川F', '510700': '川B', '510800': '川H', '510900': '川J',
  '511000': '川K', '511100': '川L', '511300': '川R', '511400': '川Z',
  '511500': '川Q', '511600': '川X', '511700': '川S', '511800': '川T',
  '511900': '川Y', '512000': '川M', '513200': '川U', '513300': '川V',
  '513400': '川W',

  // 贵州省
  '520100': '贵A', '520200': '贵B', '520300': '贵C', '520400': '贵G',
  '520500': '贵F', '520600': '贵D', '522300': '贵E', '522600': '贵H',
  '522700': '贵J',

  // 云南省
  '530100': '云A', '530300': '云D', '530400': '云F', '530500': '云M',
  '530600': '云C', '530700': '云P', '530800': '云J', '530900': '云S',
  '532300': '云E', '532500': '云G', '532600': '云H', '532800': '云K',
  '532900': '云L', '533100': '云N', '533300': '云Q', '533400': '云R',

  // 西藏自治区
  '540100': '藏A', '540200': '藏D', '540300': '藏B', '540400': '藏G',
  '540500': '藏C', '540600': '藏E', '542500': '藏F',

  // 陕西省
  '610100': '陕A/U', '610200': '陕B', '610300': '陕C', '610400': '陕D',
  '610500': '陕E', '610600': '陕J', '610700': '陕F', '610800': '陕K',
  '610900': '陕G', '611000': '陕H',

  // 甘肃省
  '620100': '甘A', '620200': '甘B', '620300': '甘C', '620400': '甘D',
  '620500': '甘E', '620600': '甘H', '620700': '甘G', '620800': '甘L',
  '620900': '甘F', '621000': '甘M', '621100': '甘J', '621200': '甘K',
  '622900': '甘N', '623000': '甘P',

  // 青海省
  '630100': '青A', '630200': '青B', '632200': '青C', '632300': '青D',
  '632500': '青E', '632600': '青F', '632700': '青G', '632800': '青H',

  // 宁夏回族自治区
  '640100': '宁A', '640200': '宁B', '640300': '宁C', '640400': '宁D',
  '640500': '宁E',

  // 新疆维吾尔自治区
  '650100': '新A', '650200': '新J', '650400': '新K', '650500': '新L',
  '652300': '新B', '652700': '新E', '652800': '新M', '652900': '新N',
  '653000': '新P', '653100': '新Q', '653200': '新R', '654000': '新F',
  '654200': '新G', '654300': '新H', '659001': '新C',

  // 港澳台
  '810000': '粤Z(港)/港',
  '820000': '粤Z(澳)/澳',
  '710000': '台',
}
