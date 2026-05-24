import pytest

from bizagent.crews.finance_crew import FinanceCrew
from bizagent.crews.hr_crew import HRCrew
from bizagent.crews.ops_crew import OperationsCrew
from bizagent.crews.sales_crew import SalesCrew, score_lead, score_to_label
from bizagent.tools.stubs import get_mock_tools


@pytest.fixture
def tools():
    return get_mock_tools()


class TestCrewImports:
    def test_all_crews_subclass_base(self, tools):
        from bizagent.crews.base import BaseCrew

        for crew_cls in [OperationsCrew, FinanceCrew, SalesCrew, HRCrew]:
            crew = crew_cls(tools)
            assert isinstance(crew, BaseCrew)

    def test_all_crews_have_domain(self, tools):
        assert OperationsCrew(tools).domain == "ops"
        assert FinanceCrew(tools).domain == "finance"
        assert SalesCrew(tools).domain == "sales"
        assert HRCrew(tools).domain == "hr"

    def test_all_crews_have_build_agents(self, tools):
        for crew_cls in [OperationsCrew, FinanceCrew, SalesCrew, HRCrew]:
            crew = crew_cls(tools)
            assert callable(crew.build_agents)

    def test_all_crews_have_build_tasks(self, tools):
        for crew_cls in [OperationsCrew, FinanceCrew, SalesCrew, HRCrew]:
            crew = crew_cls(tools)
            assert callable(crew.build_tasks)

    def test_all_crews_have_run(self, tools):
        for crew_cls in [OperationsCrew, FinanceCrew, SalesCrew, HRCrew]:
            crew = crew_cls(tools)
            assert callable(crew.run)


class TestSalesScoring:
    def test_score_lead_max(self):
        stats = {
            "budget_indicated": 25,
            "authority_level": 20,
            "need_urgency": 20,
            "timeline_stated": 15,
            "company_size_fit": 10,
            "industry_fit": 10,
            "page_depth": 5,
            "inbound_vs_outbound": 0,
        }
        assert score_lead(stats) == 100

    def test_score_lead_min(self):
        stats = {
            "budget_indicated": 0,
            "authority_level": 0,
            "need_urgency": 0,
            "timeline_stated": 0,
            "company_size_fit": 0,
            "industry_fit": 0,
            "page_depth": 0,
            "inbound_vs_outbound": -5,
        }
        assert score_lead(stats) == 0

    def test_score_lead_clamped(self):
        stats = {
            "budget_indicated": 100,
            "authority_level": 100,
            "need_urgency": 0,
            "timeline_stated": 0,
            "company_size_fit": 0,
            "industry_fit": 0,
            "page_depth": 0,
            "inbound_vs_outbound": 0,
        }
        assert score_lead(stats) == 45

    def test_score_to_label_hot(self):
        assert "Hot" in score_to_label(85)

    def test_score_to_label_warm(self):
        assert "Warm" in score_to_label(60)

    def test_score_to_label_nurture(self):
        assert "Nurture" in score_to_label(35)

    def test_score_to_label_disqualified(self):
        assert "Disqualified" in score_to_label(10)
        assert "Disqualified" in score_to_label(1)
